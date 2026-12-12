import { SITE } from "@/lib/geo/project";

// Real, current weather at the festival site from Open-Meteo (free, no key). Cached 60 s.
let cache: { at: number; body: unknown } | null = null;

export async function GET() {
  if (cache && Date.now() - cache.at < 60_000) return Response.json(cache.body);
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${SITE.lat}&longitude=${SITE.lon}` +
    `&current=temperature_2m,precipitation,weather_code,wind_speed_10m` +
    `&minutely_15=precipitation&forecast_minutely_15=8&timezone=Europe/Bucharest`;
  try {
    const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const d = await r.json();
    const body = {
      ok: true,
      source: "Open-Meteo",
      place: SITE.name,
      time: d.current?.time,
      temp: d.current?.temperature_2m,
      precipitation: d.current?.precipitation,
      code: d.current?.weather_code,
      wind: d.current?.wind_speed_10m,
      next2h: (d.minutely_15?.time ?? []).map((t: string, i: number) => ({ t: t.slice(11), mm: d.minutely_15.precipitation[i] })),
    };
    cache = { at: Date.now(), body };
    return Response.json(body);
  } catch (e) {
    if (cache) return Response.json({ ...(cache.body as object), stale: true });
    return Response.json({ ok: false, error: String(e) }, { status: 502 });
  }
}
