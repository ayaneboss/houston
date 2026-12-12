import { getScenario, toMinutes } from "./scenarios";
import type { HoustonState, ScenarioEvent } from "./types";

/** Demo mode lands this many scenario minutes before the next event. */
export const SKIP_LEAD_MIN = 2;
/** Only skip gaps longer than this (scenario minutes). */
export const SKIP_MIN_GAP = 4;

export type PlayerStep =
  | { kind: "fire"; event: ScenarioEvent }
  | { kind: "skip"; to: number }
  | { kind: "end"; at: number }
  | null;

/**
 * Pure player logic shared by the browser driver and the headless day simulator:
 * given the state, the current scenario minute and the wall clock, what happens next?
 * One step at a time, because a fired event may pause the clock.
 */
export function nextStep(s: HoustonState, minutes: number, nowMs: number): PlayerStep {
  const scenario = getScenario(s.scenario);
  const fired = new Set(s.events.map((e) => e.id));
  let upcoming: number | null = null;
  for (const e of scenario.events) {
    if (fired.has(e.id)) continue;
    const m = toMinutes(e.t, e.day);
    if (m > minutes) {
      upcoming = m;
      break; // events are in time order
    }
    return { kind: "fire", event: e };
  }
  const end = toMinutes(scenario.end);
  if (!s.clock.running) return null;
  if (minutes >= end) return { kind: "end", at: end };

  // Demo mode: nothing pending, nothing just changed, a long gap ahead → jump.
  // After the last event the night plays out in real speed (the exit waves are the finale).
  if (upcoming !== null && s.skipQuiet && nowMs >= s.holdUntilMs && !s.cards.some((c) => c.status === "pending")) {
    const target = upcoming - SKIP_LEAD_MIN;
    if (target - minutes > SKIP_MIN_GAP) return { kind: "skip", to: target };
  }
  return null;
}
