// Where an artist's jet is at a given point of its flight.
// NOVA uses a real flight track recorded on 12 Dec 2026 (shape, altitudes, speeds), replayed
// on tonight's times; other jets fly a straight line with a typical climb/cruise/descent.
import { AIRPORTS } from "./project";
import recorded from "./nova-track.json";

export type TrackPoint = { lon: number; lat: number; alt: number; gs: number; heading: number };
type Rec = { source: string; points: [number, number, number, number][] }; // [lon, lat, alt ft, gs kt], evenly spaced in time

const rec = recorded as Rec;
export const RECORDED_SOURCE = rec.points.length ? rec.source : null;

function bearing(a: { lon: number; lat: number }, b: { lon: number; lat: number }) {
  const r = Math.PI / 180;
  const y = Math.sin((b.lon - a.lon) * r) * Math.cos(b.lat * r);
  const x = Math.cos(a.lat * r) * Math.sin(b.lat * r) - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lon - a.lon) * r);
  return ((Math.atan2(y, x) / r) + 360) % 360;
}

function straight(from: keyof typeof AIRPORTS, p: number): TrackPoint {
  const a = AIRPORTS[from];
  const b = AIRPORTS.CND;
  const lon = a.lon + (b.lon - a.lon) * p;
  const lat = a.lat + (b.lat - a.lat) * p;
  const alt = Math.round(41000 * Math.min(1, p / 0.12, (1 - p) / 0.15));
  const gs = Math.round(180 + 300 * Math.min(1, p / 0.1, (1 - p) / 0.12));
  return { lon, lat, alt, gs, heading: bearing(a, b) };
}

/** Position at progress p (0 = take-off, 1 = landing). */
export function jetAt(from: keyof typeof AIRPORTS, p: number, useRecorded: boolean): TrackPoint {
  const pts = rec.points;
  if (!useRecorded || pts.length < 2) return straight(from, p);
  const f = Math.min(pts.length - 1, Math.max(0, p * (pts.length - 1)));
  const i = Math.min(pts.length - 2, Math.floor(f));
  const t = f - i;
  const [lo0, la0, al0, gs0] = pts[i];
  const [lo1, la1, al1, gs1] = pts[i + 1];
  return {
    lon: lo0 + (lo1 - lo0) * t,
    lat: la0 + (la1 - la0) * t,
    alt: Math.round(al0 + (al1 - al0) * t),
    gs: Math.round(gs0 + (gs1 - gs0) * t),
    heading: bearing({ lon: lo0, lat: la0 }, { lon: lo1, lat: la1 }),
  };
}

/** The whole path, for drawing the route line. */
export function routeLine(from: keyof typeof AIRPORTS, useRecorded: boolean): [number, number][] {
  if (useRecorded && rec.points.length > 1) return rec.points.map(([lon, lat]) => [lon, lat]);
  return [
    [AIRPORTS[from].lon, AIRPORTS[from].lat],
    [AIRPORTS.CND.lon, AIRPORTS.CND.lat],
  ];
}
