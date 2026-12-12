// Simple equirectangular projection shared by the pre-drawn maps and live markers.
export type View = { lon0: number; lon1: number; lat0: number; lat1: number; w: number };

export const SITE = { lat: 43.947, lon: 28.636, name: "Costinești" };
export const AIRPORTS = {
  LIN: { lat: 45.445, lon: 9.277, name: "Milan Linate" },
  VIE: { lat: 48.11, lon: 16.57, name: "Vienna" },
  OTP: { lat: 44.571, lon: 26.085, name: "Bucharest Otopeni" },
  CND: { lat: 44.362, lon: 28.488, name: "Constanța" },
} as const;

/** Milan → Black Sea coast. */
export const CORRIDOR: View = { lon0: 7.5, lon1: 30.5, lat0: 40.8, lat1: 48.6, w: 1000 };
/** 40 km around the festival site. */
export const SITE_VIEW: View = { lon0: 28.13, lon1: 29.14, lat0: 43.66, lat1: 44.24, w: 600 };

const k = (v: View) => v.w / ((v.lon1 - v.lon0) * Math.cos((((v.lat0 + v.lat1) / 2) * Math.PI) / 180));
export const height = (v: View) => (v.lat1 - v.lat0) * k(v);
export function project(v: View, lon: number, lat: number): [number, number] {
  const kk = k(v);
  const c = Math.cos((((v.lat0 + v.lat1) / 2) * Math.PI) / 180);
  return [(lon - v.lon0) * c * kk, (v.lat1 - lat) * kk];
}

/** Great-circle distance in km. */
export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
