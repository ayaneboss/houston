import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { renderGraphic, type Logos } from "@/lib/graphics/render";
import { templateById, type Brand } from "@/lib/graphics/templates";
import { LANGS, type Lang } from "@/lib/types";

// GET /api/graphic?t=rain&brand=bp&lang=en&w=1920&h=1080[&round=1][&mins=20&place=…]
// → PNG of a pre-drafted announcement, at exactly the screen's resolution.

type Fonts = NonNullable<NonNullable<ConstructorParameters<typeof ImageResponse>[1]>["fonts"]>;
type Assets = { fonts: Fonts; logos: Logos };
let assets: Promise<Assets> | null = null;

function load(): Promise<Assets> {
  const font = (f: string) => readFile(join(process.cwd(), "assets/fonts", f));
  const svg = async (f: string) => `data:image/svg+xml;base64,${(await readFile(join(process.cwd(), "public/brand", f))).toString("base64")}`;
  return (async () => {
    const [anton, m5, m7, m8, g5, g7, bp, nibiru] = await Promise.all([
      font("Anton-Regular.ttf"),
      font("Montserrat-Medium.ttf"),
      font("Montserrat-Bold.ttf"),
      font("Montserrat-ExtraBold.ttf"),
      font("SpaceGrotesk-Medium.ttf"),
      font("SpaceGrotesk-Bold.ttf"),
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
      ],
      logos: { bp, nibiru },
    } as Assets;
  })();
}

const num = (v: string | null, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(Math.min(7680, Math.max(64, n))) : d;
};

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const t = templateById(q.get("t") ?? "");
  if (!t) return Response.json({ ok: false, error: "unknown template" }, { status: 404 });
  const brand: Brand = q.get("brand") === "nibiru" ? "nibiru" : "bp";
  const lang = (LANGS as readonly string[]).includes(q.get("lang") ?? "") ? (q.get("lang") as Lang) : "en";
  const w = num(q.get("w"), 1920);
  const h = num(q.get("h"), 1080);
  const vars: Record<string, string> = {};
  for (const k of Object.keys(t.vars)) vars[k] = (q.get(k) ?? t.vars[k]).slice(0, 60);

  assets ??= load();
  const { fonts, logos } = await assets;
  return new ImageResponse(renderGraphic({ t, brand, lang, w, h, vars, round: q.get("round") === "1" }, logos), {
    width: w,
    height: h,
    fonts,
    headers: { "Cache-Control": "public, max-age=300" },
  });
}
