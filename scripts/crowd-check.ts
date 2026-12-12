import { createWorld, setScene, step, zoneStats, type Scene } from "../lib/crowd/sim";
const run = (scene: Scene, houston: boolean, minutes: number, every = 5) => {
  const w = createWorld(7, "evening", houston);
  setScene(w, scene);
  const t0 = performance.now();
  for (let m = 1; m <= minutes; m++) {
    for (let s = 0; s < 30; s++) step(w, 2);
    if (m % every === 0 || w.exitDone !== null) {
      const f = zoneStats(w, "front"), main = zoneStats(w, "main");
      const extra = scene === "storm" ? ["food", "market", "dome"].map((z) => `${z} ${zoneStats(w, z as never).actual}`).join(" ")
        : scene === "exit" ? Object.entries(w.queues).map(([g, q]) => `${g}:${q.length * 50}`).join(" ") + ` onsite ${w.onSite}`
        : `front est ${f.estDensity.toFixed(1)}/m² act ${f.actualDensity.toFixed(1)} · main est ${main.estimate} act ${main.actual}`;
      console.log(`  ${scene} ${houston ? "WITH" : "W/O "} +${m}m  ${extra}`);
    }
    if (w.exitDone !== null) break;
  }
  if (w.sos) console.log("  medic arrived at", w.sos.arrivedAt === null ? "not yet" : `${Math.round(w.sos.arrivedAt)} s`);
  console.log("  results", JSON.stringify(w.results), "alerts:", w.alerts.map((a) => a.text.slice(0, 70)).join(" | "));
  console.log("  perf", Math.round((performance.now() - t0) / minutes), "ms per sim minute");
};
run("surge", true, 20);
run("surge", false, 20, 10);
run("storm", true, 12, 4);
run("storm", false, 12, 4);
run("sos", true, 8, 4);
run("sos", false, 8, 4);
run("exit", true, 120, 15);
run("exit", false, 240, 30);
