import { AIRPORTS, distanceKm } from "@/lib/geo/project";

// Real aircraft positions from adsb.lol (free, open data, ODbL).
//   ?q=D-ABCD | callsign | 6-char hex  -> that aircraft right now
//   ?pick=1                            -> business jets airborne over Europe right now
type Ac = { hex: string; flight?: string; r?: string; t?: string; lat?: number; lon?: number; alt_baro?: number | "ground"; gs?: number; track?: number; seen_pos?: number };

const cache = new Map<string, { at: number; body: unknown }>();
const get = async (path: string) => {
  const r = await fetch(`https://api.adsb.lol/v2/${path}`, {
    cache: "no-store",
    headers: { "User-Agent": "houston-hackathon" },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`adsb.lol HTTP ${r.status}`);
  return ((await r.json()) as { ac?: Ac[] }).ac ?? [];
};

const shape = (a: Ac) => {
  const onGround = a.alt_baro === "ground";
  const pos = a.lat != null && a.lon != null ? { lat: a.lat, lon: a.lon } : null;
  const km = pos ? Math.round(distanceKm(pos, AIRPORTS.CND)) : null;
  return {
    hex: a.hex,
    callsign: (a.flight ?? "").trim() || null,
    reg: a.r ?? null,
    type: a.t ?? null,
    lat: a.lat ?? null,
    lon: a.lon ?? null,
    alt: onGround ? 0 : (a.alt_baro ?? null),
    onGround,
    gs: a.gs ?? null,
    heading: a.track ?? null,
    kmToConstanta: km,
    minToConstanta: km != null && a.gs && !onGround ? Math.round((km / (a.gs * 1.852)) * 60) : null,
  };
};

export async function GET(req: Request) {
  const u = new URL(req.url);
  const pick = u.searchParams.get("pick");
  const q = (u.searchParams.get("q") ?? "").trim().toUpperCase().replace(/\s+/g, "");
  const key = pick ? "pick" : q;
  if (!key) return Response.json({ ok: false, error: "missing q" }, { status: 400 });
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 20_000) return Response.json(hit.body);
  try {
    let body: unknown;
    if (pick) {
      const types = ["FA7X", "GLF6", "GLEX", "CL35"];
      const all: Ac[] = [];
      for (const t of types) all.push(...(await get(`type/${t}`)));
      const jets = all
        .filter((a) => a.lat != null && a.lat > 35 && a.lat < 60 && a.lon! > -10 && a.lon! < 35 && a.alt_baro !== "ground")
        .map(shape)
        .sort((a, b) => (a.kmToConstanta ?? 1e9) - (b.kmToConstanta ?? 1e9))
        .slice(0, 8);
      body = { ok: true, source: "adsb.lol", jets };
    } else {
      let ac: Ac[] = [];
      if (/^[0-9A-F]{6}$/.test(q)) ac = await get(`hex/${q.toLowerCase()}`);
      if (!ac.length && q.includes("-")) ac = await get(`reg/${q}`);
      if (!ac.length) ac = await get(`callsign/${q}`);
      if (!ac.length) ac = await get(`reg/${q}`);
      body = ac.length
        ? { ok: true, source: "adsb.lol", aircraft: shape(ac[0]) }
        : { ok: true, source: "adsb.lol", aircraft: null, note: "Not visible right now: on the ground with the transponder off, or out of coverage." };
    }
    cache.set(key, { at: Date.now(), body });
    return Response.json(body);
  } catch (e) {
    return Response.json({ ok: false, error: String(e) }, { status: 502 });
  }
}
