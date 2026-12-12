import { createWorld, step } from "./sim";
import { GATES, type GateId } from "./site";

const STEP_MIN = 5;
const SPAN_MIN = 150;

/** One exit run, sampled every 5 minutes: share still on site, longest gate queue in minutes. */
function sample(houston: boolean) {
  const w = createWorld(7, "exit", houston);
  const onSite: number[] = [];
  const queue: number[] = [];
  const total = w.agents.length;
  for (let m = 0; m <= SPAN_MIN; m += STEP_MIN) {
    onSite.push(Math.round((w.agents.filter((a) => a.state !== "gone").length / total) * 1000) / 1000);
    queue.push(Math.round(Math.max(...(Object.keys(GATES) as GateId[]).map((g) => w.queues[g].length / GATES[g].capacity))));
    for (let t = 0; t < STEP_MIN * 60; t += 0.5) step(w, 0.5);
  }
  return { onSite, queue };
}

export function exitCurves() {
  return { step: STEP_MIN, plan: sample(true), none: sample(false) };
}
