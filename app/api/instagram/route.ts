// Posts a card's Instagram stories to the connected account (Instagram API with Instagram Login).
// GET  /api/instagram           → is an account connected, and which one
// POST /api/instagram {cardId, brand, langs} with header x-houston-key → publish that card's stories
//
// Env (Vercel project settings, never in the repo):
//   IG_ACCESS_TOKEN      Instagram user token with instagram_business_basic + instagram_business_content_publish
//   HOUSTON_PUBLISH_KEY  passphrase the ops console must send; without it nothing can be posted
//   IG_USER_ID           optional, the account's professional id (read from /me otherwise)
//   PUBLIC_BASE_URL      optional, where Instagram fetches the images (defaults to the production URL)
// Only library items can be posted: a scripted card, or a template/statement with short fill-ins (cards ops or a
// live rule made on the night). Early warnings never go public.
import { SOCIAL_DRAFTS, draftFiles, type CardDrafts } from "@/lib/graphics/social";
import { statementById } from "@/lib/graphics/statements";
import { templateById } from "@/lib/graphics/templates";
import type { Lang } from "@/lib/types";
import { connection } from "next/server";


const API = `https://graph.instagram.com/${process.env.IG_API_VERSION || "v27.0"}`;
const LANG_SETS = ["en,ro", "ro", "en"];
type Me = { id: string; username: string };

const fail = (j: { error?: { message?: string; error_user_msg?: string } }, status: number) =>
  j.error?.error_user_msg || j.error?.message || `Instagram answered HTTP ${status}`;

let me: { at: number; v: Me } | null = null;
async function account(token: string): Promise<Me> {
  if (me && Date.now() - me.at < 10 * 60_000) return me.v;
  const r = await fetch(`${API}/me?fields=user_id,username&access_token=${encodeURIComponent(token)}`, { cache: "no-store" });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(fail(j, r.status));
  me = { at: Date.now(), v: { id: process.env.IG_USER_ID || String(j.user_id ?? j.id), username: j.username } };
  return me.v;
}

async function post(path: string, params: Record<string, string>, token: string) {
  const r = await fetch(`${API}/${path}`, { method: "POST", body: new URLSearchParams({ ...params, access_token: token }), cache: "no-store" });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(fail(j, r.status));
  return j as { id: string };
}

/** Instagram fetches the image itself; wait until the container is ready (usually a second or two). */
async function ready(container: string, token: string) {
  for (let i = 0; i < 12; i++) {
    const r = await fetch(`${API}/${container}?fields=status_code&access_token=${encodeURIComponent(token)}`, { cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (j.status_code === "FINISHED") return;
    if (j.status_code === "ERROR" || j.status_code === "EXPIRED") throw new Error(`Instagram could not take the image (${j.status_code})`);
    await new Promise((res) => setTimeout(res, 1500));
  }
  throw new Error("Instagram took too long to fetch the image");
}

/** A card made on the night: its library item, with only that item's own fill-ins, kept short. */
function libraryDrafts(raw: unknown): CardDrafts | undefined {
  const src = raw as { kind?: string; id?: string; vars?: Record<string, unknown> } | null;
  if (!src || (src.kind !== "template" && src.kind !== "statement") || typeof src.id !== "string") return undefined;
  const item = src.kind === "template" ? templateById(src.id) : statementById(src.id);
  if (!item) return undefined;
  const vars: Record<string, string> = {};
  for (const k of Object.keys(item.vars)) if (typeof src.vars?.[k] === "string") vars[k] = (src.vars[k] as string).slice(0, 60);
  return { drafts: [{ kind: src.kind, id: src.id, vars }] };
}

// a double click or two ops screens approving at once must not post twice
const recent = new Map<string, number>();

export async function GET() {
  await connection(); // answer per request, never at build time
  const token = process.env.IG_ACCESS_TOKEN;
  if (!token) return Response.json({ connected: false, reason: "notoken" });
  try {
    const a = await account(token);
    return Response.json({ connected: true, username: a.username, publish: !!process.env.HOUSTON_PUBLISH_KEY });
  } catch (e) {
    return Response.json({ connected: false, reason: (e as Error).message });
  }
}

export async function POST(req: Request) {
  const token = process.env.IG_ACCESS_TOKEN;
  const pass = process.env.HOUSTON_PUBLISH_KEY;
  if (!token) return Response.json({ error: "notoken" }, { status: 503 });
  if (!pass) return Response.json({ error: "nopass" }, { status: 503 });
  if (req.headers.get("x-houston-key") !== pass) return Response.json({ error: "badkey" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const cardId = String(body?.cardId ?? "");
  const set = SOCIAL_DRAFTS[cardId] ?? (/^(ops|live)-[\w-]{1,48}$/.test(cardId) ? libraryDrafts(body?.source) : undefined);
  if (!set || set.inCase) return Response.json({ error: "nodrafts" }, { status: 400 }); // early warnings never go public
  const brand = body?.brand === "nibiru" ? "nibiru" : "bp";
  const langs = (LANG_SETS.includes(String(body?.langs)) ? String(body.langs) : "en,ro").split(",") as Lang[];

  const dedupe = `${cardId}|${brand}|${langs}|${JSON.stringify(set.drafts)}`;
  if (Date.now() - (recent.get(dedupe) ?? 0) < 2 * 60_000) return Response.json({ ok: true, already: true });
  recent.set(dedupe, Date.now());

  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const base = (process.env.PUBLIC_BASE_URL || (prod ? `https://${prod}` : new URL(req.url).origin)).replace(/\/$/, "");
  if (/\/\/(localhost|127\.|\[::1\])/.test(base)) {
    recent.delete(dedupe);
    return Response.json({ error: "localhost" }, { status: 400 });
  }

  let posted = 0;
  try {
    const a = await account(token);
    for (const f of draftFiles(cardId, brand, langs, set).filter((x) => x.format === "story")) {
      const c = await post(`${a.id}/media`, { image_url: `${base}${f.url}&fmt=jpg`, media_type: "STORIES" }, token);
      await ready(c.id, token);
      await post(`${a.id}/media_publish`, { creation_id: c.id }, token);
      posted++;
    }
    return Response.json({ ok: true, posted, username: a.username });
  } catch (e) {
    recent.delete(dedupe);
    return Response.json({ error: (e as Error).message, posted }, { status: 502 });
  }
}
