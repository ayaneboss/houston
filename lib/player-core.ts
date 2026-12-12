import { getScenario, toMinutes } from "./scenarios";
import type { HoustonState, ScenarioEvent } from "./types";

export type PlayerStep = { kind: "fire"; event: ScenarioEvent } | { kind: "end"; at: number } | null;

/**
 * Pure player logic shared by the browser driver and the headless day simulator:
 * given the state and the current scenario minute, what should happen next?
 * One step at a time, because a fired event may pause the clock.
 */
export function nextStep(s: HoustonState, minutes: number): PlayerStep {
  const scenario = getScenario(s.scenario);
  const fired = new Set(s.events.map((e) => e.id));
  for (const e of scenario.events) {
    if (fired.has(e.id)) continue;
    if (toMinutes(e.t, e.day) > minutes) break; // events are in time order
    return { kind: "fire", event: e };
  }
  const end = toMinutes(scenario.end);
  if (minutes >= end && s.clock.running) return { kind: "end", at: end };
  return null;
}
