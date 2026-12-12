"use client";

import { useEffect, useState } from "react";
import { dispatch } from "@/lib/store";
import { scenarioMinutes } from "@/lib/reducer";
import { jumpTo } from "@/lib/player";
import { toMinutes } from "@/lib/scenarios";
import type { Clock, HoustonState, Scenario } from "@/lib/types";
import { SourceTag } from "./bits";

/** Re-anchor the clock at "now" so speed or play/pause changes don't jump the time. */
function updateClock(clock: Clock, patch: Partial<Clock>) {
  const now = Date.now();
  dispatch({ type: "clock/set", clock: { anchorMinutes: scenarioMinutes(clock, now), anchorMs: now, ...patch } });
}

const SPEEDS: { v: Clock["speed"]; label: string; hint: string }[] = [
  { v: 1, label: "Real time", hint: "1 min = 1 min" },
  { v: 10, label: "10×", hint: "1 h in 6 min" },
  { v: 60, label: "60×", hint: "1 h in 1 min" },
];

function Toggle({ on, set, children }: { on: boolean; set: (v: boolean) => void; children: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-ink-2 select-none">
      {children}
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="peer sr-only" />
      <span className="relative h-5 w-9 shrink-0 rounded-full bg-ink/15 transition peer-checked:bg-signal after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-4" />
    </label>
  );
}

type LiveWeather = { ok: boolean; temp?: number; precipitation?: number; wind?: number; time?: string; error?: string };

/**
 * The simulation control. Kept apart from the console: the console looks exactly like
 * festival day, and this dock is the only thing that drives the fictional day.
 */
export function SimDock({ s, scenario }: { s: HoustonState; scenario: Scenario }) {
  const [open, setOpen] = useState(false);
  const [weather, setWeather] = useState<LiveWeather | null>(null);
  const started = s.events.length > 0 || s.clock.anchorMinutes > toMinutes(scenario.start);
  const setClock = (patch: Partial<Clock>) => updateClock(s.clock, patch);

  useEffect(() => {
    if (!open) return;
    let stop = false;
    fetch("/api/live/weather")
      .then((r) => r.json())
      .then((d) => !stop && setWeather(d))
      .catch(() => !stop && setWeather({ ok: false, error: "unreachable" }));
    return () => {
      stop = true;
    };
  }, [open]);

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="glass rise w-[min(92vw,380px)] rounded-phi-5 p-5">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold tracking-tight">Simulation</h2>
            <button onClick={() => setOpen(false)} className="rounded-full px-2 text-ink-3 hover:text-ink" aria-label="Close">
              ✕
            </button>
          </div>
          <p className="mb-4 text-sm leading-relaxed text-ink-2">
            Plays a fictional festival day (Sat 10 Jul 2027, 14:00 → 06:30) through this console, the LED wall and visitor phones.
          </p>

          <div className="mb-3 grid grid-cols-3 gap-1.5" role="group" aria-label="Speed">
            {SPEEDS.map((sp) => (
              <button
                key={sp.v}
                onClick={() => setClock({ speed: sp.v })}
                className={`rounded-phi-3 px-2 py-2 text-center transition ${
                  s.clock.speed === sp.v ? "bg-ink text-paper" : "bg-white/45 text-ink hover:bg-white/70"
                }`}
              >
                <span className="block text-sm font-semibold">{sp.label}</span>
                <span className={`block font-mono text-[10px] ${s.clock.speed === sp.v ? "text-paper/60" : "text-ink-3"}`}>{sp.hint}</span>
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setClock({ running: !s.clock.running })}
              className="flex-1 rounded-full bg-flare px-5 py-3 text-base font-semibold text-ink shadow-[0_1rem_2rem_-1rem_rgb(232_164_79/.9)] transition hover:bg-[#eeb162]"
            >
              {s.clock.running ? "❚❚  Pause" : started ? "▶  Resume" : "▶  Start the day"}
            </button>
            <button
              onClick={() => dispatch({ type: "reset" })}
              className="glass-inset rounded-full px-4 py-3 text-sm font-medium text-ink-2 hover:bg-white/60"
            >
              Reset
            </button>
          </div>

          <div className="mt-4 space-y-2.5 border-t border-ink/[.08] pt-4">
            <Toggle on={s.skipQuiet} set={(on) => dispatch({ type: "skipquiet/set", on })}>
              Skip quiet stretches
            </Toggle>
            <Toggle on={s.autoPause} set={(on) => dispatch({ type: "autopause/set", on })}>
              Pause when an alert comes in
            </Toggle>
          </div>

          <details className="mt-4 border-t border-ink/[.08] pt-3">
            <summary className="cursor-pointer text-sm font-medium text-ink-2">Jump to a moment</summary>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {scenario.events.map((e) => (
                <button
                  key={e.id}
                  title={e.title}
                  onClick={() => jumpTo(s, toMinutes(e.t, e.day) - 1)}
                  className={`rounded-full px-2.5 py-1 font-mono text-xs transition ${
                    s.events.some((f) => f.id === e.id) ? "bg-flare/25 text-ink" : "bg-white/50 text-ink-2 hover:bg-white/80"
                  }`}
                >
                  {e.t} {e.type}
                </button>
              ))}
            </div>
          </details>

          <div className="mt-4 border-t border-ink/[.08] pt-3 text-sm">
            <div className="mb-1 flex items-center justify-between">
              <span className="font-medium text-ink-2">Live data check</span>
              <SourceTag live>real</SourceTag>
            </div>
            {!weather && <p className="text-ink-3">Asking Open-Meteo…</p>}
            {weather?.ok && (
              <p className="text-ink">
                Costinești right now: {weather.temp}°C, {weather.precipitation ? `${weather.precipitation} mm rain` : "dry"}, wind {weather.wind} km/h
                <span className="block font-mono text-[11px] text-ink-3">Open-Meteo · {weather.time?.replace("T", " ")}</span>
              </p>
            )}
            {weather && !weather.ok && <p className="text-[#8a5512]">Weather source unreachable ({weather.error})</p>}
            <p className="mt-1 text-xs text-ink-3">Real aircraft: use “Track an aircraft” in Artist arrivals.</p>
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen((o) => !o)}
        className="glass flex items-center gap-2.5 rounded-full py-2.5 pr-4 pl-3.5 text-sm font-semibold text-ink"
        aria-expanded={open}
      >
        <span className={`h-2.5 w-2.5 rounded-full ${s.clock.running ? "pulse bg-ok" : "bg-ink-3/50"}`} />
        Simulation
        <span className="font-mono text-xs font-normal text-ink-3">
          {s.clock.running ? `running ${s.clock.speed}×` : started ? "paused" : "ready"}
        </span>
      </button>
    </div>
  );
}
