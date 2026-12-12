import { composeCard } from "./graphics/compose";
import type { Channel, ScenarioEvent, SituationCard } from "./types";

// Houston's live watch: rules on real data that raise a card the moment they are crossed.
// Weather: the real Open-Meteo forecast for Costinești, next 3 hours. Flights: any real aircraft
// ops track in Artist arrivals (adsb.lol). What the rules raise goes through the same approve loop.

export type ForecastHour = { iso: string; ms: number; t: string; temp: number; prob: number; mm: number; code: number; gust: number };
export type Rules = { rainMm: number; rainProb: number; gust: number; heat: number };

/** Festival rules: what would really make ops act on the night. */
export const FESTIVAL_RULES: Rules = { rainMm: 0.5, rainProb: 60, gust: 50, heat: 32 };
/** Lower thresholds so a live card can be shown on a calm day; the card says they were on. */
export const DEMO_RULES: Rules = { rainMm: 0.1, rainProb: 25, gust: 25, heat: 20 };

type Kind = "lightning" | "rain" | "wind" | "heat";
export type Finding = { kind: Kind; hour: ForecastHour; mins: number };

const ALL: Channel[] = ["wall", "push", "stories", "bot"];
const hhmm = (ms: number) => new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" });

/** Every rule the next 3 hours cross, the earliest hour for each, most serious first. */
export function findWeather(hours: ForecastHour[], nowMs: number, r: Rules): Finding[] {
  const ahead = hours
    .map((h) => ({ h, mins: Math.round((h.ms - nowMs) / 60000) }))
    .filter((x) => x.mins > -60 && x.mins <= 180);
  const first = (kind: Kind, hit: (h: ForecastHour) => boolean): Finding[] => {
    const x = ahead.find((a) => hit(a.h));
    return x ? [{ kind, hour: x.h, mins: Math.max(0, x.mins) }] : [];
  };
  const storm = first("lightning", (h) => h.code >= 95);
  return [
    ...storm,
    ...(storm.length ? [] : first("rain", (h) => h.mm >= r.rainMm || h.prob >= r.rainProb)), // the storm card covers the rain
    ...first("wind", (h) => h.gust >= r.gust),
    ...first("heat", (h) => h.temp >= r.heat),
  ];
}

const round5 = (m: number) => String(Math.max(5, Math.round(m / 5) * 5));

/** The card (and feed line) for one finding. One card per kind and forecast hour. */
export function weatherCard(f: Finding, r: Rules, demo: boolean, nowMs: number): { card: Omit<SituationCard, "status">; event: Omit<ScenarioEvent, "card"> } | null {
  const at = hhmm(nowMs);
  const { hour: h } = f;
  const detail = {
    lightning: { en: `thunderstorm expected at ${h.t}`, ro: `furtună cu descărcări electrice la ${h.t}` },
    rain: {
      en: `${h.mm} mm of rain expected at ${h.t} (${h.prob}% chance), in about ${round5(f.mins)} min`,
      ro: `${h.mm} mm de ploaie la ${h.t} (${h.prob}% șanse), în aproximativ ${round5(f.mins)} min`,
    },
    wind: { en: `gusts of ${Math.round(h.gust)} km/h at ${h.t}`, ro: `rafale de ${Math.round(h.gust)} km/h la ${h.t}` },
    heat: { en: `${Math.round(h.temp)}°C at ${h.t}`, ro: `${Math.round(h.temp)}°C la ${h.t}` },
  }[f.kind];
  const rule = {
    lightning: { en: "thunderstorm within 3 h", ro: "furtună în următoarele 3 h" },
    rain: { en: `rain ≥ ${r.rainMm} mm/h or ≥ ${r.rainProb}% chance within 3 h`, ro: `ploaie ≥ ${r.rainMm} mm/h sau ≥ ${r.rainProb}% șanse în 3 h` },
    wind: { en: `gusts ≥ ${r.gust} km/h within 3 h`, ro: `rafale ≥ ${r.gust} km/h în 3 h` },
    heat: { en: `≥ ${r.heat}°C within 3 h`, ro: `≥ ${r.heat}°C în 3 h` },
  }[f.kind];
  // a storm still far off is a "get to shelter in N min" warning; "show paused" only once it is close
  const template = f.kind === "lightning" && f.mins > 20 ? "rain" : f.kind;
  const vars: Record<string, string> =
    template === "rain" ? { mins: round5(f.mins), place: "Arena hall" } : template === "heat" ? { temp: String(Math.round(h.temp)), place: "every bar" } : {};
  const id = `live-${f.kind}-${h.iso.slice(0, 13).replace(/[^\dT]/g, "")}`;
  const card = composeCard(
    { kind: "template", id: template, vars },
    {
      id,
      at,
      channels: ALL,
      origin: "live",
      what: {
        en: `Real forecast for Costinești (Open-Meteo, checked ${at}): ${detail.en}. Rule crossed: ${rule.en}.${demo ? " Demo thresholds are on." : ""}`,
        ro: `Prognoză reală pentru Costinești (Open-Meteo, verificată la ${at}): ${detail.ro}. Regulă depășită: ${rule.ro}.${demo ? " Pragurile de demo sunt active." : ""}`,
      },
      severity: f.kind === "lightning" ? "high" : undefined,
    },
  );
  if (!card) return null;
  if (f.kind === "lightning" && template === "rain") {
    card.title = `Thunderstorm in ≈ ${round5(f.mins)} min`;
    card.ro = { ...card.ro!, title: `Furtună în ≈ ${round5(f.mins)} min` };
  }
  return { card, event: { id: `ev-${id}`, t: at, type: "weather", title: `LIVE · ${card.title}`, ro: `LIVE · ${card.ro!.title}` } };
}

export type LiveAircraft = {
  hex: string;
  callsign: string | null;
  reg: string | null;
  type?: string | null;
  alt: number | null;
  gs?: number | null;
  onGround: boolean;
  kmToConstanta: number | null;
  minToConstanta: number | null;
};

/** An ops-only arrival card from a real aircraft: where it is, and when it would be on site. */
export function flightCard(ac: LiveAircraft, nowMs: number): { card: Omit<SituationCard, "status">; event: Omit<ScenarioEvent, "card"> } {
  const at = hhmm(nowMs);
  const name = ac.callsign ?? ac.reg ?? ac.hex;
  const what0 = `${name}${ac.type ? ` (${ac.type})` : ""}`;
  const id = `live-flight-${ac.hex}-${Math.floor(nowMs / 600_000)}`;
  const base = { id, needs_artist_ok: false, channels: [] as Channel[], detected_at: at, origin: "live" as const };
  if (ac.onGround || ac.minToConstanta == null) {
    const card: Omit<SituationCard, "status"> = {
      ...base,
      severity: "high",
      title: `${name} is still on the ground`,
      what_happened: `Real ADS-B (adsb.lol) at ${at}: ${what0} is on the ground, no take-off yet. If this is the artist's jet, every minute here moves the set.`,
      options: [{ label: "Ask the artist team for status; prepare a swap", recommended: true }, { label: "Keep watching" }],
      ro: {
        title: `${name} e încă la sol`,
        what_happened: `ADS-B real (adsb.lol) la ${at}: ${what0} e la sol, nu a decolat încă. Dacă e avionul artistului, fiecare minut aici mută setul.`,
        options: ["Cere statusul de la echipa artistului; pregătește un schimb", "Continuă monitorizarea"],
      },
    };
    return { card, event: { id: `ev-${id}`, t: at, type: "flight", title: `LIVE · ${card.title}`, ro: `LIVE · ${card.ro!.title}` } };
  }
  const eta = hhmm(nowMs + ac.minToConstanta * 60_000);
  const onSite = hhmm(nowMs + (ac.minToConstanta + 45) * 60_000);
  const card: Omit<SituationCard, "status"> = {
    ...base,
    severity: "medium",
    title: `${name}: on site ≈ ${onSite} if it lands at Constanța`,
    what_happened: `Real ADS-B (adsb.lol) at ${at}: ${what0} at ${ac.alt?.toLocaleString("en")} ft, ${Math.round(ac.gs ?? 0)} kt, ${ac.kmToConstanta} km from Constanța. At this speed it reaches Constanța ≈ ${eta}; with a 45-min convoy, on site ≈ ${onSite}.`,
    options: [{ label: `Plan the set around ${onSite} and tell the artist team`, recommended: true }, { label: "Keep watching" }],
    ro: {
      title: `${name}: la festival ≈ ${onSite} dacă aterizează la Constanța`,
      what_happened: `ADS-B real (adsb.lol) la ${at}: ${what0} la ${ac.alt?.toLocaleString("ro-RO")} ft, ${Math.round(ac.gs ?? 0)} kt, la ${ac.kmToConstanta} km de Constanța. La viteza asta ajunge la Constanța ≈ ${eta}; cu un convoi de 45 min, la festival ≈ ${onSite}.`,
      options: [`Planifică setul în jurul orei ${onSite} și anunță echipa artistului`, "Continuă monitorizarea"],
    },
  };
  return { card, event: { id: `ev-${id}`, t: at, type: "flight", title: `LIVE · ${card.title}`, ro: `LIVE · ${card.ro!.title}` } };
}
