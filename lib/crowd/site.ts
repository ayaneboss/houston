// A simple plan of the festival site, drawn for Houston (not the official artwork).
// Units are metres; x grows east (toward the sea), y grows south. Layout follows the real
// arrangement: train and bus to the west/north-west, Main Stage south, beach to the east.

export const WORLD = { x0: -40, y0: -40, x1: 990, y1: 640 };
export const SITE = { x0: 20, y0: 20, x1: 880, y1: 580 };

export type GateId = "N" | "W" | "S" | "E";
export const GATES: Record<GateId, { node: number; name: string; short: string; capacity: number; x: number; y: number }> = {
  N: { node: 0, name: "Gate A · north · buses, cars & camping", short: "A", capacity: 10, x: 200, y: 20 },
  W: { node: 1, name: "Gate B · west · train station", short: "B", capacity: 9, x: 20, y: 450 },
  S: { node: 2, name: "Gate C · south · village", short: "C", capacity: 14, x: 540, y: 580 },
  E: { node: 3, name: "Gate D · east · beach & hotels", short: "D", capacity: 8, x: 880, y: 500 },
};
/** capacity = simulated agents per minute (×50 people) */

export const NODES: [number, number][] = [
  [200, 20], // 0 North gate
  [20, 450], // 1 West gate
  [540, 580], // 2 South gate
  [880, 500], // 3 East gate
  [200, 80], // 4
  [235, 195], // 5 Orbit Stage
  [120, 450], // 6
  [340, 140], // 7
  [460, 140], // 8
  [640, 140], // 9
  [790, 160], // 10
  [330, 290], // 11 Medical tent
  [460, 235], // 12 Berăria NIBIRU (food & beer hall)
  [620, 290], // 13 Promenade arcades
  [790, 280], // 14 Arena hall
  [330, 410], // 15 Main Stage west
  [470, 360], // 16 Main Stage back
  [610, 410], // 17 Main Stage east
  [720, 480], // 18 Bars
  [820, 420], // 19
  [610, 545], // 20 South lane
  [260, 520], // 21 South-west lane
];

/** [a, b, covered] */
export const EDGES: [number, number, boolean][] = [
  [0, 4, false],
  [4, 5, false],
  [4, 7, false],
  [5, 7, false],
  [5, 11, false],
  [5, 6, false],
  [6, 1, false],
  [6, 21, false],
  [21, 15, false],
  [21, 2, false],
  [7, 8, false],
  [8, 9, false],
  [9, 10, false],
  [10, 14, false],
  [7, 11, false],
  [8, 12, false],
  [9, 13, false],
  [11, 12, true],
  [12, 13, true],
  [13, 14, true],
  [11, 15, false],
  [12, 16, false],
  [13, 17, false],
  [15, 16, false],
  [16, 17, false],
  [17, 20, false],
  [20, 2, false],
  [17, 18, false],
  [18, 19, false],
  [19, 14, false],
  [19, 3, false],
  [18, 3, false],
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

export const ZONES: Record<ZoneId, Zone> = {
  main: { id: "main", name: "Main Stage", x: 470, y: 425, rx: 135, ry: 55, node: 16 },
  front: { id: "front", name: "Main Stage front", x: 470, y: 478, rx: 75, ry: 18, node: 16 },
  orbit: { id: "orbit", name: "Orbit Stage", x: 175, y: 195, rx: 65, ry: 55, node: 5 },
  // the three covered places are the ones the rain message names (NIBIRU Arena hall, Berăria NIBIRU, Promenade arcades)
  dome: { id: "dome", name: "Arena hall", x: 800, y: 270, rx: 55, ry: 50, node: 14, covered: true, shelter: 20000 },
  food: { id: "food", name: "Berăria NIBIRU", x: 460, y: 232, rx: 70, ry: 32, node: 12, covered: true, shelter: 25000 },
  market: { id: "market", name: "Promenade arcades", x: 615, y: 245, rx: 42, ry: 22, node: 13, covered: true, shelter: 10000 },
  bars: { id: "bars", name: "Bars", x: 735, y: 470, rx: 50, ry: 30, node: 18 },
  garden: { id: "garden", name: "Planet garden", x: 215, y: 350, rx: 60, ry: 55, node: 6 },
};

/** Areas in m² used to turn people into people-per-m². */
export const zoneArea = (z: Zone) => Math.PI * z.rx * z.ry;

export const STAGES = [
  { name: "MAIN STAGE", x: 390, y: 500, w: 160, h: 38 },
  { name: "ORBIT", x: 72, y: 150, w: 30, h: 90 },
];

export const POIS = [
  { label: "+", name: "Medical", x: 330, y: 290, tone: "alert" },
  { label: "i", name: "Info", x: 290, y: 70, tone: "signal" },
  { label: "i", name: "Info", x: 660, y: 530, tone: "signal" },
  { label: "💧", name: "Water", x: 560, y: 360, tone: "signal" },
  { label: "💧", name: "Water", x: 250, y: 420, tone: "signal" },
] as const;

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
