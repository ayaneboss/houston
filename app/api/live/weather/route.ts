import { SITE } from "@/lib/geo/project";

// Real, current weather at the festival site from Open-Meteo (free, no key), plus the next hours
// for Houston's live-watch rules. Cached 60 s.
let cache: { at: number; body: unknown } | null = null;

export async function GET() {
  if (cache && Date.now() - cache.at < 60_000) return Response.json(cache.body);
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${SITE.lat}&longitude=${SITE.lon}` +
    `&current=temperature_2m,precipitation,weather_code,wind_speed_10m` +
    `&minutely_15=precipitation&forecast_minutely_15=8` +
    `&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_gusts_10m&forecast_hours=4&timezone=Europe/Bucharest`;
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
      hours: (d.hourly?.time ?? []).map((t: string, i: number) => ({
        iso: t,
        // local time → absolute ms (Open-Meteo gives the offset: +2 h in winter, +3 h in summer)
        ms: Date.parse(`${t}:00Z`) - (d.utc_offset_seconds ?? 0) * 1000,
        t: t.slice(11),
        temp: d.hourly.temperature_2m[i],
        prob: d.hourly.precipitation_probability[i] ?? 0,
        mm: d.hourly.precipitation[i] ?? 0,
        code: d.hourly.weather_code[i] ?? 0,
        gust: d.hourly.wind_gusts_10m[i] ?? 0,
      })),
    };
    cache = { at: Date.now(), body };
    return Response.json(body);
  } catch (e) {
    if (cache) return Response.json({ ...(cache.body as object), stale: true });
    return Response.json({ ok: false, error: String(e) }, { status: 502 });
  }
}
