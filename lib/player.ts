"use client";

import { useEffect } from "react";
import { dispatch, useHouston } from "./store";
import { scenarioMinutes } from "./reducer";
import { nextStep } from "./player-core";
import { getScenario, toMinutes } from "./scenarios";
import type { HoustonState } from "./types";

/**
 * The scenario player. Runs only on /ops (one driver), checks the clock 5×/s and fires
 * every scripted event whose time has passed. Stops at the scenario's end.
 */
export function useScenarioDriver() {
  const s = useHouston();
  useEffect(() => {
    if (!s.clock.running) return;
    const id = setInterval(() => {
      const now = Date.now();
      const step = nextStep(s, scenarioMinutes(s.clock, now), now);
      if (step?.kind === "fire") dispatch({ type: "event/fire", event: step.event, nowMs: now });
      if (step?.kind === "skip")
        dispatch({ type: "clock/set", clock: { running: true, anchorMinutes: step.to, anchorMs: now } });
      if (step?.kind === "end")
        dispatch({ type: "clock/set", clock: { running: false, anchorMinutes: step.at, anchorMs: now } });
    }, 200);
    return () => clearInterval(id);
  }, [s]);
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
