// The fictional festival day around the scenario: everything a real ops console would show
// on Saturday 10 July 2027. Pure functions of scenario minutes + shared state, so every
// screen and the simulator agree. All names and numbers are invented for the demo.
import { AIRPORTS, SITE, distanceKm } from "./geo/project";
import { effectiveLineup } from "./live";
import { toMinutes } from "./scenarios";
import type { HoustonState } from "./types";

export const FESTIVAL = {
  name: "Beach, Please! 2027",
  place: "Costinești, RO",
  day: "Day 3",
  tickets: 155_000,
};

/** "Sat 10 Jul" before midnight, "Sun 11 Jul" after. */
export const dateLabel = (minutes: number) => (minutes >= 1440 ? "Sun 11 Jul 2027" : "Sat 10 Jul 2027");

/** Piecewise-linear curve through [minute, value] points. */
export function curve(points: [number, number][], m: number) {
  if (m <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x0, y0] = points[i - 1];
    if (m <= x1) return y0 + ((y1 - y0) * (m - x0)) / (x1 - x0);
  }
  return points[points.length - 1][1];
}

const T = (t: string) => toMinutes(t);
const sentAt = (s: HoustonState, id: string) => s.broadcasts.find((b) => b.card_id === id)?.sent_min;
const approvedAt = (s: HoustonState, id: string) =>
  s.cards.some((c) => c.id === id && c.status === "approved") ? (sentAt(s, id) ?? 0) : undefined;

// ── Timetable ────────────────────────────────────────────────────────────────

export type StageSlot = { artist: string; start: number; end: number; time: string; moved?: boolean; headliner?: boolean };
export type Stage = { name: string; slots: StageSlot[] };

const OTHER_STAGES: { name: string; slots: [string, string][]; ends: string }[] = [
  {
    name: "Orbit Stage",
    slots: [
      ["17:00", "SALT SIGNAL"],
      ["18:30", "MIRA VANE"],
      ["20:00", "THE PARALLAX"],
      ["21:30", "ATLAS & KAI"],
      ["23:30", "VELA MOON"],
      ["01:00", "OKTAV"],
      ["02:30", "HALO 7"],
    ],
    ends: "04:30",
  },
  {
    name: "Beach Dome",
    slots: [
      ["16:00", "SANDGLASS"],
      ["18:00", "LOW ORBIT"],
      ["20:30", "NEON TIDE"],
      ["23:00", "DRIFTMODE"],
      ["01:30", "CORALINE SKY"],
    ],
    ends: "06:00",
  },
];

export function stages(s: HoustonState, scenarioLineup: { artist: string; time: string }[]): Stage[] {
  const planned = new Map(scenarioLineup.map((l) => [l.artist, l.time]));
  const main: Stage = {
    name: "Main Stage",
    slots: effectiveLineup(s).map((l) => ({
      artist: l.artist,
      start: l.start,
      end: l.end,
      time: l.time,
      headliner: l.headliner,
      moved: planned.get(l.artist) !== l.time,
    })),
  };
  const others = OTHER_STAGES.map((st) => ({
    name: st.name,
    slots: st.slots.map(([time, artist], i) => ({
      artist,
      time,
      start: T(time),
      end: i + 1 < st.slots.length ? T(st.slots[i + 1][0]) : T(st.ends),
    })),
  }));
  return [main, ...others];
}

// ── Crowd, traffic, parking ─────────────────────────────────────────────────

/** People on site, in thousands. The exit only drains fast if the zone plan was sent. */
export function crowdOnSite(s: HoustonState, m: number) {
  const base = curve(
    [
      [T("14:00"), 22],
      [T("16:00"), 48],
      [T("18:00"), 85],
      [T("20:00"), 128],
      [T("22:00"), 150],
      [T("23:00"), 153],
      [T("01:00"), 149],
      [T("03:00"), 136],
      [T("05:30"), 118],
    ],
    m,
  );
  if (m <= T("05:30")) return base;
  const exitPlan = approvedAt(s, "c5") !== undefined;
  return curve(exitPlan ? [[T("05:30"), 118], [T("06:30"), 34]] : [[T("05:30"), 118], [T("06:30"), 81]], m);
}

/** DN39 Eforie → site travel time in minutes (normal: 35). */
export function dn39Minutes(s: HoustonState, m: number) {
  const exitPlan = approvedAt(s, "c5") !== undefined;
  let v = curve(
    [
      [T("14:00"), 52],
      [T("15:00"), 62],
      [T("16:00"), 70],
      [T("17:00"), 74],
      [T("18:00"), 72],
      [T("19:00"), 60],
      [T("21:00"), 44],
      [T("23:00"), 38],
      [T("01:00"), 35],
      [T("05:00"), 35],
      [T("05:30"), 48],
      [T("06:00"), exitPlan ? 55 : 95],
      [T("06:30"), exitPlan ? 50 : 105],
    ],
    m,
  );
  // Arrivals advice (bus 39B, staggered parking) takes the edge off the afternoon jam.
  const c1 = approvedAt(s, "c1");
  if (c1 !== undefined && m > c1 + 15 && m < T("21:00")) v *= 0.82;
  return Math.round(v);
}

export const PARKING = [
  { zone: "P1", label: "North", cap: 9000, fill: [["14:00", 35], ["16:00", 80], ["18:00", 100]] },
  { zone: "P2", label: "DN39 East", cap: 8000, fill: [["14:00", 10], ["17:00", 60], ["19:00", 97]] },
  { zone: "P3", label: "DN39 South", cap: 10000, fill: [["14:00", 5], ["18:00", 55], ["20:00", 92], ["22:00", 96]] },
  { zone: "P4", label: "Tuzla overflow", cap: 6000, fill: [["18:00", 0], ["20:00", 40], ["22:00", 78]] },
] as const;

/** Parking fill in % per zone. With the exit plan each zone drains in its own wave. */
export function parking(s: HoustonState, m: number, waves: { zone: string; at: string }[]) {
  const exitPlan = approvedAt(s, "c5") !== undefined;
  return PARKING.map((p) => {
    const pts = p.fill.map(([t, v]) => [T(t), v] as [number, number]);
    let pct = curve(pts, Math.min(m, T("05:30")));
    if (m > T("05:30")) {
      const wave = waves.find((w) => w.zone === p.zone);
      const start = exitPlan && wave ? T(wave.at) : T("05:30");
      const drain = exitPlan ? 40 : 160; // minutes to empty
      if (m > start) pct = Math.max(exitPlan ? 4 : 30, pct * (1 - (m - start) / drain));
    }
    return { ...p, pct: Math.round(pct) };
  });
}

// ── Weather ─────────────────────────────────────────────────────────────────

export type Hour = { t: string; temp: number; sky: "sun" | "partly" | "cloud" | "shower" | "storm" | "clear"; rain: number; wind: number };

/** Forecast for the site, issued 13:00. */
export const FORECAST: Hour[] = [
  { t: "14:00", temp: 29, sky: "sun", rain: 0, wind: 14 },
  { t: "16:00", temp: 30, sky: "sun", rain: 0, wind: 16 },
  { t: "18:00", temp: 28, sky: "partly", rain: 5, wind: 18 },
  { t: "20:00", temp: 26, sky: "partly", rain: 15, wind: 20 },
  { t: "22:00", temp: 24, sky: "shower", rain: 55, wind: 26 },
  { t: "23:00", temp: 22, sky: "storm", rain: 70, wind: 38 },
  { t: "00:00", temp: 21, sky: "cloud", rain: 25, wind: 22 },
  { t: "02:00", temp: 20, sky: "clear", rain: 5, wind: 14 },
  { t: "04:00", temp: 19, sky: "clear", rain: 0, wind: 12 },
  { t: "06:00", temp: 20, sky: "sun", rain: 0, wind: 12 },
];

export function weatherNow(m: number) {
  const pts = FORECAST.map((h) => T(h.t));
  let i = 0;
  while (i + 1 < pts.length && pts[i + 1] <= m) i++;
  const h = FORECAST[i];
  const temp = Math.round(curve(FORECAST.map((f) => [T(f.t), f.temp] as [number, number]), m));
  const rainRate = rainAtSite(m);
  const sky = rainRate > 0 ? "storm" : h.sky;
  return { ...h, temp, sky, rainRate };
}

/**
 * The storm cell: comes in from the west-south-west at 40 km/h, as summer storms on this
 * coast do, crosses the site 23:00–23:15 and is out over the sea by 23:20.
 */
export const STORM = {
  heading: 68, // degrees, moving toward east-north-east
  speedKmh: 40,
  radiusKm: 6,
  overSite: "23:09", // centre passes the site; rain edge arrives 23:00
  visibleFrom: "21:40",
  goneAt: "23:45",
};

/** Storm cell centre at minute m, or null when it isn't on radar. */
export function stormCell(m: number) {
  if (m < T(STORM.visibleFrom) || m > T(STORM.goneAt)) return null;
  const km = ((m - T(STORM.overSite)) / 60) * STORM.speedKmh; // signed distance along the track
  const r = (STORM.heading * Math.PI) / 180;
  const lat = SITE.lat + ((km * Math.cos(r)) / 111.2);
  const lon = SITE.lon + ((km * Math.sin(r)) / (111.2 * Math.cos((SITE.lat * Math.PI) / 180)));
  const distance = distanceKm(SITE, { lat, lon });
  const approaching = km < 0;
  const etaMin = approaching ? Math.max(0, ((distance - STORM.radiusKm) / STORM.speedKmh) * 60) : 0;
  return { lat, lon, distance, approaching, etaMin, overSite: distance <= STORM.radiusKm };
}

/** Rain rate at the site in mm/h. */
export function rainAtSite(m: number) {
  const c = stormCell(m);
  if (!c || c.distance > STORM.radiusKm) return 0;
  return Math.round(14 * (1 - c.distance / STORM.radiusKm) * 10) / 10 + 2;
}

// ── Artist arrivals ─────────────────────────────────────────────────────────

type Leg = {
  artist: string;
  how: "jet" | "car" | "on_site";
  callsign?: string;
  from: string;
  fromAp?: keyof typeof AIRPORTS;
  plannedDep?: string;
  dep?: string;
  arr?: string;
  onSite: string;
  /** use the recorded real track for this flight's path */
  recordedTrack?: boolean;
};

export const LEGS: Leg[] = [
  { artist: "VORTEX BOYS", how: "on_site", from: "Hotel Costinești", onSite: "14:00" },
  { artist: "ECHO 9", how: "car", from: "Bucharest", onSite: "14:00" },
  { artist: "KAIRA", how: "car", from: "Bucharest", dep: "12:30", onSite: "15:10" },
  { artist: "LUNA RAY", how: "car", from: "OTP airport", dep: "13:10", onSite: "15:40" },
  { artist: "DJ ORBIT", how: "jet", callsign: "ORB27", from: "Vienna", fromAp: "VIE", plannedDep: "14:50", dep: "14:50", arr: "16:35", onSite: "17:20" },
  { artist: "NOVA", how: "jet", callsign: "NVA23", from: "Milan Linate", fromAp: "LIN", plannedDep: "19:00", dep: "21:00", arr: "23:05", onSite: "23:50", recordedTrack: true },
];

export type ArrivalStatus =
  | { kind: "on_site"; since: string }
  | { kind: "scheduled"; dep: string }
  | { kind: "late_on_ground"; lateMin: number; plannedDep: string }
  | { kind: "airborne"; progress: number; etaMin: number; arr: string }
  | { kind: "landed"; arr: string; onSite: string }
  | { kind: "driving"; onSite: string };

export function arrivalStatus(leg: Leg, m: number): ArrivalStatus {
  const onSite = T(leg.onSite);
  if (m >= onSite) return { kind: "on_site", since: leg.onSite };
  if (leg.how !== "jet") return { kind: "driving", onSite: leg.onSite };
  const dep = T(leg.dep!);
  const arr = T(leg.arr!);
  const planned = T(leg.plannedDep!);
  if (m < dep) {
    if (m > planned + 10) return { kind: "late_on_ground", lateMin: Math.round(m - planned), plannedDep: leg.plannedDep! };
    return { kind: "scheduled", dep: leg.plannedDep! };
  }
  if (m < arr) return { kind: "airborne", progress: (m - dep) / (arr - dep), etaMin: Math.round(arr - m), arr: leg.arr! };
  return { kind: "landed", arr: leg.arr!, onSite: leg.onSite };
}
