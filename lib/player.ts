"use client";

import { useEffect } from "react";
import { dispatch, useHouston } from "./store";
import { scenarioMinutes } from "./reducer";
import { getScenario, toMinutes } from "./scenarios";
import type { HoustonState } from "./types";

/**
 * The scenario player. Runs only on /ops (one driver), checks the clock 5×/s and fires
 * every scripted event whose time has passed. Jumping the clock forward fires everything
 * in between, in order. Stops at the scenario's end.
 */
export function useScenarioDriver() {
  const s = useHouston();
  useEffect(() => {
    if (!s.clock.running) return;
    const id = setInterval(() => tick(s), 200);
    return () => clearInterval(id);
  }, [s]);
}

function tick(s: HoustonState) {
  const now = Date.now();
  const minutes = scenarioMinutes(s.clock, now);
  const scenario = getScenario(s.scenario);
  const fired = new Set(s.events.map((e) => e.id));
  for (const e of scenario.events) {
    if (fired.has(e.id)) continue;
    if (toMinutes(e.t, e.day) > minutes) break; // events are in time order
    dispatch({ type: "event/fire", event: e, nowMs: now });
    return; // one per tick: a fired event may pause the clock
  }
  const end = toMinutes(scenario.end);
  if (minutes >= end) {
    dispatch({ type: "clock/set", clock: { running: false, anchorMinutes: end, anchorMs: now } });
  }
}

/**
 * Jump to a scenario time and stop there, ready to press Start. Events before it fire
 * silently (no auto-pause); jumping backwards resets the night first.
 */
export function jumpTo(s: HoustonState, minutes: number) {
  const now = Date.now();
  if (minutes < scenarioMinutes(s.clock, now)) dispatch({ type: "reset" });
  for (const e of getScenario(s.scenario).events) {
    if (toMinutes(e.t, e.day) > minutes) break;
    dispatch({ type: "event/fire", event: e, nowMs: now, silent: true });
  }
  dispatch({ type: "clock/set", clock: { running: false, anchorMinutes: minutes, anchorMs: now } });
}
