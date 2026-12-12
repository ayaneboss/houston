// Crowd simulation for the site demo. 3,000 agents × 50 people = 150,000 on site.
// 15% carry the Houston app with location on; Houston only sees those phones and scales
// them up with the exact gate-scan total. The "actual" grid exists only in the simulation,
// so the demo can show how close the estimate gets.
import {
  DESTINATIONS,
  EDGES,
  GATES,
  NODES,
  SHELTERS,
  SITE,
  ZONES,
  zoneArea,
  type GateId,
  type ZoneId,
} from "./site";
import { DEFAULT_SCENARIO, getScenario, toMinutes } from "../scenarios";

export const PEOPLE_PER_AGENT = 50;
export const AGENT_COUNT = 3000;
export const PHONE_SHARE = 0.15;
export const CELL = 20;
export const COLS = Math.ceil((SITE.x1 - SITE.x0) / CELL);
export const ROWS = Math.ceil((SITE.y1 - SITE.y0) / CELL);
const CELL_M2 = CELL * CELL;
const FRONT_LIMIT = 4; // people per m² where Houston starts redirecting

export type Scene = "evening" | "surge" | "storm" | "sos" | "exit";
export const SCENES: Record<Scene, { label: string; clock: number; blurb: string }> = {
  evening: { label: "Evening", clock: 22 * 60, blurb: "People spread across the stages, food and bars." },
  surge: { label: "Headliner surge", clock: 22 * 60 + 40, blurb: "Everyone heads for the Main Stage before the headliner." },
  storm: { label: "Storm", clock: 23 * 60, blurb: "A storm cell is 20 minutes out; people need shelter." },
  sos: { label: "Medical SOS", clock: 23 * 60 + 30, blurb: "Someone presses SOS in the app, deep in the Main Stage crowd." },
  exit: { label: "Exit", clock: 29 * 60 + 30, blurb: "Last set ends at 05:30: 150,000 people leave." },
};

const WEIGHTS: Record<"evening" | "surge", Partial<Record<ZoneId, number>>> = {
  evening: { main: 0.3, front: 0.05, orbit: 0.2, dome: 0.14, food: 0.12, market: 0.05, bars: 0.09, garden: 0.05 },
  surge: { main: 0.42, front: 0.3, orbit: 0.08, dome: 0.06, food: 0.06, market: 0.03, bars: 0.03, garden: 0.02 },
};

export const NAMES = [
  "Ana", "Mihai", "Ioana", "Andrei", "Elena", "Radu", "Maria", "Vlad", "Sofia", "Luca",
  "Irina", "Bogdan", "Diana", "Tudor", "Alexia", "Matei", "Bianca", "Ștefan", "Daria", "Paul",
];

export type Agent = {
  id: number;
  x: number;
  y: number;
  phone: boolean;
  follows: boolean; // acts on Houston's advice (app users always; others via wall + staff, 70%)
  dest: number;
  off: number;
  speed: number;
  state: "walk" | "stay" | "queue" | "gone";
  route: [number, number][];
  ri: number;
  zone: ZoneId | null;
  stayUntil: number;
  gate?: GateId;
  leaveAt?: number;
  tracked?: number;
  note?: string;
  /** storm: shelter to walk to once `leaveAt` passes */
  pending?: [number, number, number];
};

export type Alert = { t: number; text: string; tone: "flare" | "alert" | "ok" | "signal" };
export type ExitResult = { lastOutMin: number; worstWaitMin: number; worstGate: GateId };

export type World = {
  scene: Scene;
  houston: boolean;
  t: number;
  clock0: number;
  agents: Agent[];
  actual: Float32Array;
  est: Float32Array;
  phonesOnSite: number;
  onSite: number;
  rain: boolean;
  frontRedirect: boolean;
  shelterPick: Partial<Record<ZoneId, number>>;
  sos: null | { x: number; y: number; path: [number, number][]; medic: [number, number]; seg: number; arrivedAt: number | null; laneOpen: boolean };
  queues: Record<GateId, number[]>;
  served: Record<GateId, number>;
  worstWait: Record<GateId, number>;
  exitDone: number | null;
  results: { with?: ExitResult; without?: ExitResult };
  alerts: Alert[];
  rng: () => number;
};

// ── helpers ─────────────────────────────────────────────────────────────────

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);
const cellOf = (x: number, y: number) => {
  const c = Math.min(COLS - 1, Math.max(0, Math.floor((x - SITE.x0) / CELL)));
  const r = Math.min(ROWS - 1, Math.max(0, Math.floor((y - SITE.y0) / CELL)));
  return r * COLS + c;
};
export const densityAt = (g: Float32Array, x: number, y: number) => g[cellOf(x, y)];

function pickWeighted<T extends string>(w: Partial<Record<T, number>>, r: number): T {
  const entries = Object.entries(w) as [T, number][];
  const total = entries.reduce((n, [, v]) => n + v, 0);
  let acc = 0;
  for (const [k, v] of entries) {
    acc += v / total;
    if (r <= acc) return k;
  }
  return entries[entries.length - 1][0];
}

function pointIn(zone: ZoneId, rng: () => number, side?: "sides"): [number, number] {
  const z = ZONES[zone];
  for (;;) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng());
    const x = z.x + Math.cos(a) * r * z.rx;
    const y = z.y + Math.sin(a) * r * z.ry;
    // Main Stage sides: keep out of the front-centre block
    if (side === "sides" && Math.abs(x - z.x) < 80) continue;
    return [x, y];
  }
}

const inZone = (zone: ZoneId, x: number, y: number) => {
  const z = ZONES[zone];
  return ((x - z.x) / z.rx) ** 2 + ((y - z.y) / z.ry) ** 2 <= 1;
};

// ── graph ───────────────────────────────────────────────────────────────────

const ADJ: { to: number; len: number; covered: boolean; edge: number }[][] = NODES.map(() => []);
EDGES.forEach(([a, b, covered], i) => {
  const len = dist(...NODES[a], ...NODES[b]);
  ADJ[a].push({ to: b, len, covered, edge: i });
  ADJ[b].push({ to: a, len, covered, edge: i });
});
const GATE_NODES = new Set(Object.values(GATES).map((g) => g.node));

function nearestNode(x: number, y: number) {
  let best = 4;
  let bd = Infinity;
  NODES.forEach(([nx, ny], i) => {
    if (GATE_NODES.has(i)) return;
    const d = dist(x, y, nx, ny);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}

function edgeDensity(w: World, e: number) {
  const [a, b] = EDGES[e];
  const [ax, ay] = NODES[a];
  const [bx, by] = NODES[b];
  let s = 0;
  for (let k = 1; k <= 5; k++) s += densityAt(w.est, ax + ((bx - ax) * k) / 6, ay + ((by - ay) * k) / 6);
  return s / 5;
}

function nearLane(w: World, x: number, y: number, pad = 9) {
  if (!w.sos || !w.sos.laneOpen) return false;
  const p = w.sos.path;
  for (let i = 0; i + 1 < p.length; i++) {
    const [ax, ay] = p[i];
    const [bx, by] = p[i + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    if (dist(x, y, ax + dx * t, ay + dy * t) < pad) return true;
  }
  return false;
}

/** Shortest path between nodes. Houston-aware routes avoid crowds, rain and the medic lane. */
function path(w: World, from: number, to: number, aware: boolean) {
  const n = NODES.length;
  const d = new Array(n).fill(Infinity);
  const prev = new Array(n).fill(-1);
  const done = new Array(n).fill(false);
  d[from] = 0;
  for (;;) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!done[i] && (u < 0 || d[i] < d[u])) u = i;
    if (u < 0 || d[u] === Infinity) break;
    if (u === to) break;
    done[u] = true;
    for (const e of ADJ[u]) {
      let c = e.len;
      if (aware) {
        c *= 1 + 0.7 * edgeDensity(w, e.edge);
        if (w.rain && !e.covered) c *= 1.8;
        const [mx, my] = [(NODES[u][0] + NODES[e.to][0]) / 2, (NODES[u][1] + NODES[e.to][1]) / 2];
        if (nearLane(w, mx, my, 20)) c += 5000;
      }
      if (d[u] + c < d[e.to]) {
        d[e.to] = d[u] + c;
        prev[e.to] = u;
      }
    }
  }
  const out: number[] = [];
  for (let v = to; v >= 0; v = prev[v]) out.unshift(v);
  return out[0] === from ? out : [from, to];
}

function routeTo(w: World, a: Agent, tx: number, ty: number, toNode: number, aware: boolean) {
  const nodes = path(w, nearestNode(a.x, a.y), toNode, aware);
  const pts: [number, number][] = nodes.map((i) => [NODES[i][0] + a.off * 6, NODES[i][1] + a.off * 4]);
  pts.push([tx, ty]);
  a.route = pts;
  a.ri = 0;
  a.state = "walk";
}

const aware = (w: World, a: Agent) => w.houston && a.follows;

// ── world ───────────────────────────────────────────────────────────────────

export function createWorld(seed = 7, scene: Scene = "evening", houston = true): World {
  const rng = mulberry32(seed);
  const shares = DESTINATIONS.map((d) => d.share);
  const w: World = {
    scene,
    houston,
    t: 0,
    clock0: SCENES[scene].clock,
    agents: [],
    actual: new Float32Array(COLS * ROWS),
    est: new Float32Array(COLS * ROWS),
    phonesOnSite: 0,
    onSite: 0,
    rain: false,
    frontRedirect: false,
    shelterPick: {},
    sos: null,
    queues: { N: [], W: [], S: [], E: [] },
    served: { N: 0, W: 0, S: 0, E: 0 },
    worstWait: { N: 0, W: 0, S: 0, E: 0 },
    exitDone: null,
    results: {},
    alerts: [],
    rng,
  };
  let tracked = 0;
  for (let i = 0; i < AGENT_COUNT; i++) {
    let r = rng();
    let dest = 0;
    while (dest < shares.length - 1 && r > shares[dest]) r -= shares[dest++];
    const phone = rng() < PHONE_SHARE;
    const zone = pickWeighted(WEIGHTS.evening, rng());
    const [x, y] = pointIn(zone, rng);
    const a: Agent = {
      id: i,
      x,
      y,
      phone,
      follows: phone || rng() < 0.7,
      dest,
      off: rng() * 2 - 1,
      speed: 1.0 + rng() * 0.5,
      state: "stay",
      route: [],
      ri: 0,
      zone,
      stayUntil: rng() * 1200,
    };
    if (phone && tracked < NAMES.length && i % 7 === 0) a.tracked = tracked++;
    w.agents.push(a);
  }
  computeGrids(w);
  setScene(w, scene);
  return w;
}

export function setScene(w: World, scene: Scene) {
  const keepResults = w.results;
  w.scene = scene;
  w.t = 0;
  w.clock0 = SCENES[scene].clock;
  w.rain = scene === "storm";
  w.frontRedirect = false;
  w.shelterPick = {};
  w.sos = null;
  w.alerts = [];
  w.exitDone = null;
  w.results = keepResults;
  if (scene !== "exit") {
    // bring back anyone who left in a previous exit run
    for (const a of w.agents)
      if (a.state === "gone" || a.state === "queue") {
        const z = pickWeighted(WEIGHTS.evening, w.rng());
        [a.x, a.y] = pointIn(z, w.rng);
        a.zone = z;
        a.state = "stay";
      }
    w.queues = { N: [], W: [], S: [], E: [] };
  }
  for (const a of w.agents) a.note = undefined;

  if (scene === "evening" || scene === "surge" || scene === "sos") {
    const spread = scene === "surge" ? 600 : 1200;
    for (const a of w.agents) a.stayUntil = w.rng() * spread;
  }
  if (scene === "sos") startSos(w);
  if (scene === "storm") startStorm(w);
  if (scene === "exit") startExit(w);
}

/**
 * How many people are on site (the ops dashboard follows the day: 22,000 at 14:00, 150,000 by
 * 22:00). Agents past the count wait outside; anyone coming back appears in an evening spot.
 */
export function setPresence(w: World, people: number) {
  const n = Math.max(0, Math.min(AGENT_COUNT, Math.round(people / PEOPLE_PER_AGENT)));
  for (const a of w.agents) {
    if (a.id >= n) {
      if (a.state !== "gone") a.state = "gone";
    } else if (a.state === "gone") {
      const z = pickWeighted(WEIGHTS.evening, w.rng());
      [a.x, a.y] = pointIn(z, w.rng);
      a.zone = z;
      a.state = "stay";
      a.stayUntil = w.t + w.rng() * 1200;
    }
  }
  computeGrids(w);
}

export function setHouston(w: World, on: boolean) {
  w.houston = on;
  setScene(w, w.scene);
}

// ── scenes ──────────────────────────────────────────────────────────────────

function chooseZone(w: World, a: Agent) {
  const weights = w.scene === "surge" || w.scene === "sos" ? WEIGHTS.surge : WEIGHTS.evening;
  let zone = pickWeighted(weights, w.rng());
  let side: "sides" | undefined;
  if (zone === "front" && w.frontRedirect && aware(w, a)) {
    zone = "main";
    side = "sides";
    a.note = "Front area is full. Best view from the sides of the Main Stage.";
  }
  const [x, y] = pointIn(zone, w.rng, side);
  a.zone = zone;
  routeTo(w, a, x, y, ZONES[zone].node, aware(w, a));
}

function startStorm(w: World) {
  push(w, "Storm cell 20 min out. Sending people to 3 covered areas, balanced by how full each one is.", "alert");
  // Houston's count of each roof starts from who is already under it, as the phones show it
  // (phones in the zone, scaled to the crowd); everyone it sends is added on top.
  const here = w.agents.filter((a) => a.state !== "gone");
  const scale = here.length / Math.max(1, here.filter((a) => a.phone).length);
  for (const z of SHELTERS) w.shelterPick[z] = here.filter((a) => a.phone && inZone(z, a.x, a.y)).length * scale;
  for (const a of w.agents) {
    if (a.state === "gone") continue;
    // already under a roof: stay there
    const under = SHELTERS.find((z) => inZone(z, a.x, a.y));
    if (under) {
      a.zone = under;
      a.stayUntil = Infinity;
      continue;
    }
    const goes = aware(w, a) || w.rng() < 0.6;
    if (!goes) {
      a.stayUntil = Infinity;
      continue;
    }
    let pick: ZoneId;
    if (aware(w, a)) {
      // nearest shelter that still has room, by Houston's count of who it already sent where
      const open = SHELTERS.filter((z) => (w.shelterPick[z] ?? 0) * PEOPLE_PER_AGENT < ZONES[z].shelter!);
      if (!open.length) {
        a.stayUntil = Infinity;
        a.note = "Covered areas are full. Stay where you are, away from terraces and rigging. Free ponchos at the bars.";
        continue;
      }
      pick = open
        .map((z) => {
          const full = ((w.shelterPick[z] ?? 0) * PEOPLE_PER_AGENT) / ZONES[z].shelter!;
          return { z, cost: dist(a.x, a.y, ZONES[z].x, ZONES[z].y) * (1 + 2 * full) };
        })
        .sort((p, q) => p.cost - q.cost)[0].z;
      a.note = `Rain in 20 min. Shelter: ${ZONES[pick].name}, ${Math.max(1, Math.round(dist(a.x, a.y, ZONES[pick].x, ZONES[pick].y) / 70))} min walk. Room is saved for you.`;
    } else {
      pick = SHELTERS.map((z) => ({ z, d: dist(a.x, a.y, ZONES[z].x, ZONES[z].y) })).sort((p, q) => p.d - q.d)[0].z;
    }
    w.shelterPick[pick] = (w.shelterPick[pick] ?? 0) + 1;
    const [x, y] = pointIn(pick, w.rng);
    a.zone = pick;
    a.stayUntil = Infinity;
    const delay = w.rng() * (aware(w, a) ? 120 : 420);
    a.route = [];
    a.state = "stay";
    a.leaveAt = delay;
    a.pending = [x, y, ZONES[pick].node];
  }
}

function startSos(w: World) {
  const x = 425;
  const y = 462;
  const medicPath: [number, number][] = [NODES[11], NODES[15], [380, 440], [x, y]];
  w.sos = { x, y, path: medicPath, medic: [...NODES[11]], seg: 0, arrivedAt: null, laneOpen: w.houston };
  push(
    w,
    w.houston
      ? "SOS pressed in the app at Main Stage west. Medics dispatched; phones nearby asked to clear a lane."
      : "SOS reported by a steward. Medics push through the crowd.",
    "alert",
  );
  for (const a of w.agents) {
    a.stayUntil = Math.max(a.stayUntil, 240 + w.rng() * 600);
  }
}

/** The published exit waves: minutes after the last set (05:30) each gate opens for leaving. */
function exitOpens(): Record<GateId, number> {
  const waves = getScenario(DEFAULT_SCENARIO).exit_waves;
  const opens = { N: 0, W: 0, S: 0, E: 0 } as Record<GateId, number>;
  for (const g of Object.keys(GATES) as GateId[]) {
    const wave = waves.find((x) => x.zone === GATES[g].short);
    opens[g] = wave ? Math.max(0, toMinutes(wave.at) - SCENES.exit.clock) : 0;
  }
  return opens;
}
const exitWaves = () => getScenario(DEFAULT_SCENARIO).exit_waves.map((x) => `${x.zone} ${x.at}`).join(" · ");

function startExit(w: World) {
  // reset positions to a late-night spread around the stages
  for (const a of w.agents) {
    const z = pickWeighted({ main: 0.6, orbit: 0.12, dome: 0.12, bars: 0.1, food: 0.06 }, w.rng());
    [a.x, a.y] = pointIn(z, w.rng);
    a.zone = z;
    a.state = "stay";
    a.route = [];
    a.stayUntil = Infinity;
  }
  w.queues = { N: [], W: [], S: [], E: [] };
  w.served = { N: 0, W: 0, S: 0, E: 0 };
  w.worstWait = { N: 0, W: 0, S: 0, E: 0 };

  const gateIds = Object.keys(GATES) as GateId[];
  // Houston follows the plan the wall, the phones and Ask Houston publish: gate by gate
  // (D 05:30 · C 05:45 · B 06:00 · A 06:15). A gate lets people out from its wave on. Each person
  // gets the gate for where they are going that lets them out soonest, and a time to leave the
  // bar so they reach it when it can take them: wait at the bars, not at the gate.
  const opens = exitOpens();
  const freeAt: Record<GateId, number> = { ...opens }; // minute the gate can take its next person
  const take = (g: GateId, from: number) => {
    const slot = Math.max(freeAt[g], from);
    freeAt[g] = slot + 1 / GATES[g].capacity;
    return slot;
  };
  // people who ignore advice go first in the count: Houston plans around them
  const order = [...w.agents].sort((p, q) => Number(aware(w, p)) - Number(aware(w, q)) || p.id - q.id);
  for (const a of order) {
    const d = DESTINATIONS[a.dest];
    if (aware(w, a)) {
      let best: GateId = "S";
      let bc = Infinity;
      let bestSlot = 0;
      let bestWalk = 0;
      for (const g of gateIds) {
        const out = d.gates[g];
        if (out === undefined) continue;
        const walk = dist(a.x, a.y, GATES[g].x, GATES[g].y) / 70;
        const slot = Math.max(freeAt[g], walk);
        if (slot + out < bc) {
          bc = slot + out;
          best = g;
          bestSlot = slot;
          bestWalk = walk;
        }
      }
      take(best, bestSlot);
      a.gate = best;
      a.leaveAt = Math.max(opens[best], bestSlot - bestWalk + w.rng() * 0.5) * 60;
      if (a.phone) {
        const hh = SCENES.exit.clock + Math.round(a.leaveAt / 60);
        a.note = `Your exit: Gate ${GATES[best].short}, leave at ${String(Math.floor(hh / 60) % 24).padStart(2, "0")}:${String(hh % 60).padStart(2, "0")}. ${d.name}.`;
      }
    } else {
      a.leaveAt = w.rng() * 6 * 60;
      // without guidance: half head for the main entrance, the rest for the gate they know best
      const known = (Object.entries(d.gates) as [GateId, number][]).sort((p, q) => p[1] - q[1])[0][0];
      a.gate = w.rng() < 0.5 ? "S" : known;
      if (w.houston) take(a.gate, a.leaveAt / 60);
    }
  }
  push(
    w,
    w.houston
      ? `Exit plan sent, gate by gate: ${exitWaves()}. Each phone gets its gate and a time to leave.`
      : "Last set over. No exit plan: everyone leaves at once.",
    w.houston ? "ok" : "flare",
  );
}

function push(w: World, text: string, tone: Alert["tone"]) {
  w.alerts.unshift({ t: w.t, text, tone });
  w.alerts = w.alerts.slice(0, 6);
}

// ── tick ────────────────────────────────────────────────────────────────────

export function computeGrids(w: World) {
  const actual = new Float32Array(COLS * ROWS);
  const phones = new Float32Array(COLS * ROWS);
  let on = 0;
  let ph = 0;
  for (const a of w.agents) {
    if (a.state === "gone") continue;
    const c = cellOf(a.x, a.y);
    actual[c] += 1;
    on++;
    if (a.phone) {
      phones[c] += 1;
      ph++;
    }
  }
  w.onSite = on * PEOPLE_PER_AGENT;
  w.phonesOnSite = ph * PEOPLE_PER_AGENT;
  const scale = ph ? on / ph : 0; // calibrated by the exact gate-scan count
  const smooth = (src: Float32Array, k: number) => {
    const out = new Float32Array(COLS * ROWS);
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        let s = 0;
        let n = 0;
        for (let dr = -1; dr <= 1; dr++)
          for (let dc = -1; dc <= 1; dc++) {
            const rr = r + dr;
            const cc = c + dc;
            if (rr < 0 || cc < 0 || rr >= ROWS || cc >= COLS) continue;
            const wgt = dr === 0 && dc === 0 ? 4 : dr === 0 || dc === 0 ? 2 : 1;
            s += src[rr * COLS + cc] * wgt;
            n += wgt;
          }
        out[r * COLS + c] = ((s / n) * k * PEOPLE_PER_AGENT) / CELL_M2;
      }
    return out;
  };
  w.actual = smooth(actual, 1);
  w.est = smooth(phones, scale);
}

export function zoneStats(w: World, zone: ZoneId) {
  let actual = 0;
  let phones = 0;
  for (const a of w.agents) {
    if (a.state === "gone" || !inZone(zone, a.x, a.y)) continue;
    actual++;
    if (a.phone) phones++;
  }
  const on = w.onSite / PEOPLE_PER_AGENT;
  const ph = w.phonesOnSite / PEOPLE_PER_AGENT;
  const estimate = ph ? (phones * on) / ph : 0;
  const area = zoneArea(ZONES[zone]);
  return {
    actual: actual * PEOPLE_PER_AGENT,
    estimate: Math.round(estimate * PEOPLE_PER_AGENT),
    phones: phones * PEOPLE_PER_AGENT,
    actualDensity: (actual * PEOPLE_PER_AGENT) / area,
    estDensity: (estimate * PEOPLE_PER_AGENT) / area,
  };
}

export function step(w: World, dt: number) {
  w.t += dt;
  const t = w.t;

  // Houston watches the Main Stage front.
  if ((w.scene === "surge" || w.scene === "sos") && !w.frontRedirect) {
    const f = zoneStats(w, "front");
    if (f.estDensity > FRONT_LIMIT) {
      w.frontRedirect = w.houston;
      if (w.houston)
        for (const a of w.agents) {
          if (a.zone !== "front" || !aware(w, a)) continue;
          if (a.state === "walk" || w.rng() < 0.3) {
            const [x, y] = pointIn("main", w.rng, "sides");
            a.zone = "main";
            a.note = "Front area is full. Best view from the sides of the Main Stage.";
            routeTo(w, a, x, y, ZONES.main.node, true);
          }
        }
      push(
        w,
        w.houston
          ? `Main Stage front ≈ ${f.estDensity.toFixed(1)} people/m² and rising. New arrivals sent to the sides. Confirm on camera 3.`
          : `Main Stage front ≈ ${f.estDensity.toFixed(1)} people/m². Nobody is redirecting arrivals.`,
        "flare",
      );
      if (!w.houston) w.frontRedirect = true; // only report once
    }
  }

  for (const a of w.agents) {
    if (a.state === "gone" || a.state === "queue") continue;
    const pending = a.pending;
    if (pending && a.leaveAt !== undefined && t >= a.leaveAt && w.scene === "storm") {
      a.pending = undefined;
      routeTo(w, a, pending[0], pending[1], pending[2], aware(w, a));
    }
    if (w.scene === "exit" && a.state === "stay" && a.leaveAt !== undefined && t >= a.leaveAt && a.gate) {
      const g = GATES[a.gate];
      routeTo(w, a, g.x, g.y, g.node, aware(w, a));
      a.zone = null;
    }
    if (a.state === "stay") {
      if (t >= a.stayUntil && w.scene !== "exit" && w.scene !== "storm") chooseZone(w, a);
      else {
        // small shuffle in place
        a.x += (w.rng() - 0.5) * 0.6 * dt;
        a.y += (w.rng() - 0.5) * 0.6 * dt;
      }
    }
    if (a.state === "walk") {
      const d = densityAt(w.actual, a.x, a.y);
      const v = (a.speed / (1 + d * 0.35)) * dt;
      const [tx, ty] = a.route[a.ri];
      const dd = dist(a.x, a.y, tx, ty);
      if (dd <= v) {
        a.x = tx;
        a.y = ty;
        a.ri++;
        if (a.ri >= a.route.length) {
          if (w.scene === "exit" && a.gate && a.zone === null) {
            a.state = "queue";
            w.queues[a.gate].push(a.id);
          } else {
            a.state = "stay";
            a.stayUntil = t + 600 + w.rng() * 1500;
          }
        }
      } else {
        a.x += ((tx - a.x) / dd) * v;
        a.y += ((ty - a.y) / dd) * v;
      }
    }
    // clear the medic lane
    if (w.sos?.laneOpen && a.follows && nearLane(w, a.x, a.y)) {
      const [mx, my] = w.sos.medic;
      const nx = a.x - mx;
      const ny = a.y - my;
      const l = Math.hypot(nx, ny) || 1;
      a.x += (ny / l) * 1.2 * dt * (a.off > 0 ? 1 : -1);
      a.y += (-nx / l) * 1.2 * dt * (a.off > 0 ? 1 : -1);
    }
  }

  // Medic walks the lane (slowed by the crowd if no lane was cleared).
  if (w.sos && w.sos.arrivedAt === null) {
    const s = w.sos;
    const [tx, ty] = s.path[s.seg + 1];
    const d = densityAt(w.actual, s.medic[0], s.medic[1]);
    const v = (s.laneOpen ? 2.6 : 2.6 / (1 + d * 0.9)) * dt;
    const dd = dist(s.medic[0], s.medic[1], tx, ty);
    if (dd <= v) {
      s.medic = [tx, ty];
      s.seg++;
      if (s.seg >= s.path.length - 1) {
        s.arrivedAt = t;
        push(w, `Medics reached the patient in ${Math.floor(t / 60)} min ${Math.round(t % 60)} s.`, s.laneOpen ? "ok" : "flare");
      }
    } else {
      s.medic = [s.medic[0] + ((tx - s.medic[0]) / dd) * v, s.medic[1] + ((ty - s.medic[1]) / dd) * v];
    }
  }

  // Gates let people out at their capacity; queues fan out behind each gate.
  if (w.scene === "exit") {
    for (const g of Object.keys(GATES) as GateId[]) {
      const q = w.queues[g];
      w.served[g] += (GATES[g].capacity / 60) * dt;
      while (w.served[g] >= 1 && q.length) {
        const id = q.shift()!;
        w.agents[id].state = "gone";
        w.served[g] -= 1;
      }
      if (!q.length) w.served[g] = Math.min(w.served[g], 1);
      w.worstWait[g] = Math.max(w.worstWait[g], q.length / GATES[g].capacity);
      const gx = GATES[g].x;
      const gy = GATES[g].y;
      const cx = (SITE.x0 + SITE.x1) / 2;
      const cy = (SITE.y0 + SITE.y1) / 2;
      const base = Math.atan2(cy - gy, cx - gx);
      q.forEach((id, k) => {
        const a = w.agents[id];
        // sunflower packing in a half-disc behind the gate
        const r = 6 + Math.sqrt(k) * 3.4;
        const ang = base + ((k * 2.39996) % Math.PI) - Math.PI / 2;
        a.x = gx + Math.cos(ang) * r;
        a.y = gy + Math.sin(ang) * r;
      });
    }
    if (w.exitDone === null && w.agents.every((a) => a.state === "gone")) {
      w.exitDone = t;
      const worstGate = (Object.keys(w.worstWait) as GateId[]).sort((p, q) => w.worstWait[q] - w.worstWait[p])[0];
      w.results[w.houston ? "with" : "without"] = {
        lastOutMin: Math.round(t / 60),
        worstWaitMin: Math.round(w.worstWait[worstGate]),
        worstGate,
      };
      push(w, `Site empty after ${Math.round(t / 60)} min. Worst gate wait: ${Math.round(w.worstWait[worstGate])} min (Gate ${GATES[worstGate].short}).`, "ok");
    }
  }

  computeGrids(w);
}

export function clockLabel(w: World) {
  const m = Math.floor(w.clock0 + w.t / 60) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
