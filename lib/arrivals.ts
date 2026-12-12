// Artist arrivals on the fictional day: who is on site, who is late, and when they are
// expected. Pure functions of scenario minutes.
import type { AIRPORTS } from "./geo/project";
import { toMinutes } from "./scenarios";

const T = (t: string) => toMinutes(t);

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

/**
 * When the artist is expected on site, as ops can know it at minute m. A jet still on the
 * ground can't be there sooner than "leaves now + the trip"; one in the air or a car keeps its ETA.
 */
export function expectedOnSite(leg: Leg, m: number): number {
  const onSite = T(leg.onSite);
  if (m >= onSite || leg.how !== "jet") return onSite;
  const dep = T(leg.dep!);
  if (m >= dep) return onSite;
  const trip = onSite - dep;
  const planned = T(leg.plannedDep!);
  return Math.max(m, planned) + trip;
}

/** Will this artist miss the start of their slot? Unknown artists (other stages) never are. */
export function artistLate(artist: string, slotStart: number, m: number): boolean {
  const leg = LEGS.find((l) => l.artist === artist);
  return !!leg && expectedOnSite(leg, m) > Math.max(slotStart, m);
}
