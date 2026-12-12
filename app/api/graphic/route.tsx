import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { renderGraphic, renderStatement, type Logos } from "@/lib/graphics/render";
import { statementById } from "@/lib/graphics/statements";
import { templateById, type Brand } from "@/lib/graphics/templates";
import { LANGS, type Lang } from "@/lib/types";

// GET /api/graphic?t=rain&brand=bp&lang=en&w=1920&h=1080[&round=1][&mins=20&place=…]
// → PNG of a pre-drafted announcement, at exactly the screen's resolution.
// GET /api/graphic?st=artist-delay&langs=en,ro&brand=bp&w=1080&h=1920[&artist=…]
// → the same, as an official statement in the festival's plain style (Instagram story / post).

type Fonts = NonNullable<NonNullable<ConstructorParameters<typeof ImageResponse>[1]>["fonts"]>;
type Assets = { fonts: Fonts; logos: Logos };
let assets: Promise<Assets> | null = null;

function load(): Promise<Assets> {
  const font = (f: string) => readFile(join(process.cwd(), "assets/fonts", f));
  const svg = async (f: string) => `data:image/svg+xml;base64,${(await readFile(join(process.cwd(), "public/brand", f))).toString("base64")}`;
  return (async () => {
    const [anton, m5, m7, m8, g5, g7, a4, a7, bp, nibiru] = await Promise.all([
      font("Anton-Regular.ttf"),
      font("Montserrat-Medium.ttf"),
      font("Montserrat-Bold.ttf"),
      font("Montserrat-ExtraBold.ttf"),
      font("SpaceGrotesk-Medium.ttf"),
      font("SpaceGrotesk-Bold.ttf"),
      font("Arimo-Regular.ttf"),
      font("Arimo-Bold.ttf"),
      svg("bp-logo.svg"),
      svg("nibiru-logo.svg"),
    ]);
    return {
      fonts: [
        { name: "Anton", data: anton, weight: 400, style: "normal" },
        { name: "Montserrat", data: m5, weight: 500, style: "normal" },
        { name: "Montserrat", data: m7, weight: 700, style: "normal" },
        { name: "Montserrat", data: m8, weight: 800, style: "normal" },
        { name: "Space Grotesk", data: g5, weight: 500, style: "normal" },
        { name: "Space Grotesk", data: g7, weight: 700, style: "normal" },
        { name: "Arimo", data: a4, weight: 400, style: "normal" },
        { name: "Arimo", data: a7, weight: 700, style: "normal" },
      ],
      logos: { bp, nibiru },
    } as Assets;
  })();
}

const num = (v: string | null, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(Math.min(7680, Math.max(64, n))) : d;
};

/**
 * Render cost grows with area, and this route is public: a 7680×7680 request tied up a server
 * for minutes. Anything larger than about 4.2 megapixels (a 3840×1080 LED strip, two 1080×1920
 * stories) or wider than 3840 is rendered smaller with the same shape; the screen scales it up.
 */
const MAX_PX = 3840 * 1100;
const MAX_SIDE = 3840;
function fit(w: number, h: number): [number, number] {
  const k = Math.min(1, MAX_SIDE / Math.max(w, h), Math.sqrt(MAX_PX / (w * h)));
  return [Math.max(64, Math.round(w * k)), Math.max(64, Math.round(h * k))];
}

const isLang = (l: string | null): l is Lang => (LANGS as readonly string[]).includes(l ?? "");

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const brand: Brand = q.get("brand") === "nibiru" ? "nibiru" : "bp";
  const st = q.get("st") ? statementById(q.get("st")!) : undefined;
  const t = st ? undefined : templateById(q.get("t") ?? "");
  if (!st && !t) return Response.json({ ok: false, error: "unknown template" }, { status: 404 });
  const defaults = (st ?? t)!.vars;
  const [w, h] = fit(num(q.get("w"), st ? 1080 : 1920), num(q.get("h"), st ? 1920 : 1080));
  const vars: Record<string, string> = {};
  for (const k of Object.keys(defaults)) vars[k] = (q.get(k) ?? defaults[k]).slice(0, 60);

  assets ??= load();
  const { fonts, logos } = await assets;
  let tree;
  if (st) {
    const langs = [...new Set((q.get("langs") ?? "en,ro").split(",").filter(isLang))].slice(0, 3);
    tree = renderStatement({ st, brand, langs: langs.length ? langs : ["en"], w, h, vars }, logos);
  } else {
    const lang = isLang(q.get("lang")) ? (q.get("lang") as Lang) : "en";
    tree = renderGraphic({ t: t!, brand, lang, w, h, vars, round: q.get("round") === "1" }, logos);
  }
  const img = new ImageResponse(tree, { width: w, height: h, fonts, headers: { "Cache-Control": "public, max-age=300" } });
  if (q.get("fmt") !== "jpg") return img;
  // Instagram's publishing API only takes JPEG
  const sharp = (await import("sharp")).default;
  const jpg = await sharp(Buffer.from(await img.arrayBuffer())).flatten({ background: "#000" }).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpg), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=300" } });
}
