// The festival site, traced on the official Beach, Please! 2026 map (public/crowd/site-map.webp),
// which the heat map draws underneath. Coordinates are written in map pixels and stored in metres
// (0.65 m per pixel): x grows east (towards the sea), y grows south.

export const MAP = { src: "/crowd/site-map.webp", w: 1892, h: 1466 };
const S = 0.65;
const P = (x: number, y: number): [number, number] => [x * S, y * S];

export const WORLD = { x0: 0, y0: 0, x1: MAP.w * S, y1: MAP.h * S };
export const SITE = WORLD;

export type GateId = "N" | "W" | "S" | "E";
const gate = (node: number, name: string, short: string, capacity: number, px: number, py: number) => {
  const [x, y] = P(px, py);
  return { node, name, short, capacity, x, y };
};
/** capacity = simulated agents per minute (×50 people) */
export const GATES: Record<GateId, { node: number; name: string; short: string; capacity: number; x: number; y: number }> = {
  N: gate(0, "Gate A · north · buses, cars & camping", "A", 10, 245, 215),
  W: gate(1, "Gate B · west · train station", "B", 9, 45, 450),
  S: gate(2, "Gate C · south · village", "C", 14, 690, 1325),
  E: gate(3, "Gate D · east · beach & hotels", "D", 8, 1500, 1140),
};

export const NODES: [number, number][] = (
  [
    [245, 215], // 0 Gate A (north, the ACCES RAPID corner)
    [45, 450], // 1 Gate B (west)
    [690, 1325], // 2 Gate C (south)
    [1500, 1140], // 3 Gate D (east, the ACCES RAPID corner)
    [370, 280], // 4 north-west junction
    [275, 360], // 5 plaza C
    [385, 400], // 6 west lane
    [390, 505], // 7 west roundabout
    [600, 295], // 8 top avenue
    [900, 300], // 9 top avenue · central lane
    [1100, 290], // 10 top avenue
    [1300, 300], // 11 top avenue east
    [1420, 360], // 12 stage B
    [895, 420], // 13 central lane
    [840, 555], // 14 central roundabout
    [600, 505], // 15 west–central path
    [200, 450], // 16 lane to Gate B
    [440, 820], // 17 planet garden roundabout
    [770, 690], // 18 planet garden, north-east
    [770, 994], // 19 planet garden, south-east
    [835, 700], // 20 promenade strip
    [850, 885], // 21 strip south end · first aid
    [980, 762], // 22 triangle roundabout
    [870, 1000], // 23 Main Stage west
    [985, 920], // 24 Main Stage back
    [1100, 1000], // 25 Main Stage east
    [1065, 505], // 26 Berăria (food court)
    [1258, 545], // 27 food court centre
    [1273, 690], // 28 Arena hall
    [1380, 450], // 29 food court, north-east
    [1495, 470], // 30 east promenade, north
    [1485, 700], // 31 east promenade
    [1505, 900], // 32 east promenade, south
    [1320, 1010], // 33 bars · hype
    [1173, 872], // 34 triangle field, south-east
    [700, 1250], // 35 lawn to Gate C
    [1110, 240], // 36 Promenade arcades
  ] as [number, number][]
).map(([x, y]) => P(x, y));

/** [a, b, covered] */
export const EDGES: [number, number, boolean][] = [
  [0, 4, false],
  [0, 5, false],
  [5, 4, false],
  [4, 6, false],
  [6, 7, false],
  [5, 16, false],
  [16, 1, false],
  [16, 7, false],
  [4, 8, false],
  [8, 9, false],
  [9, 10, false],
  [10, 11, false],
  [11, 12, false],
  [9, 36, true],
  [36, 11, true],
  [10, 36, false],
  [9, 13, false],
  [13, 14, false],
  [7, 15, false],
  [15, 14, false],
  [7, 17, false],
  [17, 18, false],
  [18, 20, false],
  [14, 20, false],
  [17, 19, false],
  [19, 23, false],
  [20, 21, false],
  [21, 23, false],
  [21, 24, false],
  [23, 24, false],
  [24, 25, false],
  [14, 22, false],
  [22, 21, false],
  [22, 34, false],
  [22, 28, false],
  [34, 25, false],
  [34, 32, false],
  [34, 33, false],
  [25, 33, false],
  [33, 32, false],
  [33, 3, false],
  [32, 3, false],
  [31, 32, false],
  [30, 31, false],
  [12, 30, false],
  [11, 29, false],
  [13, 26, false],
  [10, 26, false],
  [26, 27, true],
  [27, 28, true],
  [27, 29, false],
  [29, 30, false],
  [28, 31, false],
  [19, 35, false],
  [35, 2, false],
];

export type ZoneId = "main" | "front" | "orbit" | "dome" | "food" | "market" | "bars" | "garden";
export type Zone = {
  id: ZoneId;
  name: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  node: number;
  covered?: boolean;
  /** people the shelter holds */
  shelter?: number;
};

const zone = (id: ZoneId, name: string, px: number, py: number, rx: number, ry: number, node: number, extra: Partial<Zone> = {}): Zone => {
  const [x, y] = P(px, py);
  return { id, name, x, y, rx: rx * S, ry: ry * S, node, ...extra };
};

export const ZONES: Record<ZoneId, Zone> = {
  main: zone("main", "Main Stage", 985, 1040, 150, 100, 24),
  front: zone("front", "Main Stage front", 985, 1118, 90, 24, 24),
  orbit: zone("orbit", "Orbit Stage", 1415, 365, 105, 70, 12),
  // the three covered places are the ones the rain message names (NIBIRU Arena hall, Berăria NIBIRU, Promenade arcades)
  dome: zone("dome", "Arena hall", 1255, 690, 100, 72, 28, { covered: true, shelter: 20000 }),
  food: zone("food", "Berăria NIBIRU", 1065, 505, 150, 80, 26, { covered: true, shelter: 25000 }),
  market: zone("market", "Promenade arcades", 1110, 232, 175, 26, 36, { covered: true, shelter: 10000 }),
  bars: zone("bars", "Bars", 1320, 1010, 90, 70, 33),
  garden: zone("garden", "Planet garden", 480, 930, 210, 170, 17),
};

/** Areas in m² used to turn people into people-per-m². */
export const zoneArea = (z: Zone) => Math.PI * z.rx * z.ry;

/** The SOS scene: first aid by the promenade strip, the person on the Main Stage lawn, west of the front. */
export const MEDIC = { from: P(850, 885), path: [P(850, 885), P(860, 960), P(895, 1045), P(925, 1082)] as [number, number][] };

export const SHELTERS: ZoneId[] = ["food", "market", "dome"];

/** Where people go after the gate, and how far each gate is from it (minutes walking outside). */
export type Destination = { id: string; name: string; share: number; gates: Partial<Record<GateId, number>> };
export const DESTINATIONS: Destination[] = [
  { id: "train", name: "Train · Gara Costinești", share: 0.18, gates: { W: 2, S: 8, N: 9 } },
  { id: "bus", name: "Bus 39B · bus station", share: 0.15, gates: { N: 2, W: 8 } },
  { id: "p1", name: "Car · north via DN39", share: 0.15, gates: { N: 4, E: 12 } },
  { id: "p3", name: "Car · south towards Tuzla", share: 0.14, gates: { S: 4, W: 10 } },
  { id: "village", name: "Walk · Costinești village", share: 0.2, gates: { S: 3, E: 6, W: 9 } },
  { id: "beach", name: "Walk · beach hotels", share: 0.1, gates: { E: 3, S: 7 } },
  { id: "camp", name: "Camping", share: 0.08, gates: { N: 1 } },
];
