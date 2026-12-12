import type { Scenario } from "../types";
import bp2027 from "./beach-please-2027.json";

export const SCENARIOS: Record<string, Scenario> = {
  [bp2027.id]: bp2027 as Scenario,
};

export const DEFAULT_SCENARIO = bp2027.id;

export function getScenario(id: string): Scenario {
  return SCENARIOS[id] ?? SCENARIOS[DEFAULT_SCENARIO];
}

/**
 * "HH:MM" -> minutes on the scenario timeline. A night runs past midnight, so without an
 * explicit day, anything before noon counts as the next day (05:30 -> 1770).
 */
export function toMinutes(t: string, day?: number): number {
  const [h, m] = t.split(":").map(Number);
  const base = h * 60 + m;
  if (day !== undefined) return day * 1440 + base;
  return base < 12 * 60 ? base + 1440 : base;
}
