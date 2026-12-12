import { createWorld, step, zoneStats } from "./sim";
import { SHELTERS, ZONES } from "./site";

const DT = 0.5;

/**
 * Storm: 20 minutes from the warning to the rain. How full the fullest shelter is when it
 * starts (share of its capacity), and how many people are in a shelter beyond its capacity.
 */
function storm(houston: boolean) {
  const w = createWorld(7, "storm", houston);
  for (let t = 0; t < 20 * 60; t += DT) step(w, DT);
  let fullest = 0;
  let beyond = 0;
  for (const z of SHELTERS) {
    const n = zoneStats(w, z).actual;
    fullest = Math.max(fullest, n / ZONES[z].shelter!);
    beyond += Math.max(0, n - ZONES[z].shelter!);
  }
  return { fullestShare: Math.round(fullest * 100) / 100, beyondCapacity: Math.round(beyond / 100) * 100 };
}

/** SOS: minutes until the medics reach the person. */
function sos(houston: boolean) {
  const w = createWorld(7, "sos", houston);
  for (let t = 0; t < 20 * 60 && w.sos?.arrivedAt == null; t += DT) step(w, DT);
  return { medicMin: Math.round(((w.sos?.arrivedAt ?? 20 * 60) / 60) * 10) / 10 };
}

/** Exit after the last set: minutes until the site is empty, and the longest wait at a gate. */
function exit(houston: boolean) {
  const w = createWorld(7, "exit", houston);
  for (let t = 0; t < 300 * 60 && w.exitDone === null; t += DT) step(w, DT);
  const r = w.results[houston ? "with" : "without"];
  return { emptyMin: r?.lastOutMin ?? 300, worstWaitMin: r?.worstWaitMin ?? 0 };
}

export function impactRuns() {
  return {
    storm: { with: storm(true), without: storm(false) },
    sos: { with: sos(true), without: sos(false) },
    exit: { with: exit(true), without: exit(false) },
  };
}
