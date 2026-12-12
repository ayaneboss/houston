"use client";

import { useEffect, useState } from "react";
import { dispatch } from "@/lib/store";
import { scenarioMinutes } from "@/lib/reducer";
import { jumpTo } from "@/lib/player";
import { toMinutes } from "@/lib/scenarios";
import { eventTitle } from "@/lib/scenarios/ro";
import { useT, useUiLang } from "@/lib/i18n";
import type { Clock, HoustonState, Scenario } from "@/lib/types";
import { SourceTag } from "./bits";

/** Re-anchor the clock at "now" so speed or play/pause changes don't jump the time. */
function updateClock(clock: Clock, patch: Partial<Clock>) {
  const now = Date.now();
  dispatch({ type: "clock/set", clock: { anchorMinutes: scenarioMinutes(clock, now), anchorMs: now, ...patch } });
}

const SPEEDS: Clock["speed"][] = [1, 10, 60];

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
  const t = useT();
  const lang = useUiLang();

  useEffect(() => {
    if (!open) return;
    let stop = false;
    fetch("/api/live/weather")
      .then((r) => r.json())
      .then((d) => !stop && setWeather(d))
      .catch(() => !stop && setWeather({ ok: false, error: "offline" }));
    return () => {
      stop = true;
    };
  }, [open]);

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="glass rise w-[min(92vw,380px)] rounded-phi-5 p-5">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold tracking-tight">{t.simulation}</h2>
            <button onClick={() => setOpen(false)} className="rounded-full px-2 text-ink-3 hover:text-ink" aria-label={t.close}>
              ✕
            </button>
          </div>
          <p className="mb-4 text-sm leading-relaxed text-ink-2">
            {t.simAbout}
          </p>

          <div className="mb-3 grid grid-cols-3 gap-1.5" role="group" aria-label="Speed">
            {SPEEDS.map((v, i) => (
              <button
                key={v}
                onClick={() => setClock({ speed: v })}
                className={`rounded-phi-3 px-2 py-2 text-center transition ${
                  s.clock.speed === v ? "bg-ink text-paper" : "bg-white/45 text-ink hover:bg-white/70"
                }`}
              >
                <span className="block text-sm font-semibold">{t.speeds[i].label}</span>
                <span className={`block font-mono text-[10px] ${s.clock.speed === v ? "text-paper/60" : "text-ink-3"}`}>{t.speeds[i].hint}</span>
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setClock({ running: !s.clock.running })}
              className="flex-1 rounded-full bg-flare px-5 py-3 text-base font-semibold text-ink shadow-[0_1rem_2rem_-1rem_rgb(232_164_79/.9)] transition hover:bg-[#eeb162]"
            >
              {s.clock.running ? t.pause : started ? t.resume : t.startDay}
            </button>
            <button
              onClick={() => (!started || window.confirm(t.confirmReset)) && dispatch({ type: "reset" })}
              className="glass-inset rounded-full px-4 py-3 text-sm font-medium text-ink-2 hover:bg-white/60"
            >
              {t.reset}
            </button>
          </div>

          <div className="mt-4 space-y-2.5 border-t border-ink/[.08] pt-4">
            <Toggle on={s.skipQuiet} set={(on) => dispatch({ type: "skipquiet/set", on })}>
              {t.skipQuiet}
            </Toggle>
            <Toggle on={s.autoPause} set={(on) => dispatch({ type: "autopause/set", on })}>
              {t.autoPause}
            </Toggle>
          </div>

          <details className="mt-4 border-t border-ink/[.08] pt-3">
            <summary className="cursor-pointer text-sm font-medium text-ink-2">{t.jump}</summary>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {scenario.events.map((e) => (
                <button
                  key={e.id}
                  title={eventTitle(e, lang)}
                  onClick={() => {
                    const to = toMinutes(e.t, e.day) - 1;
                    const back = to < scenarioMinutes(s.clock) && (s.cards.length > 0 || s.broadcasts.length > 0);
                    if (!back || window.confirm(t.confirmJumpBack)) jumpTo(s, to);
                  }}
                  className={`rounded-full px-2.5 py-1 font-mono text-xs transition ${
                    s.events.some((f) => f.id === e.id) ? "bg-flare/25 text-ink" : "bg-white/50 text-ink-2 hover:bg-white/80"
                  }`}
                >
                  {e.t} {t.eventType[e.type]}
                </button>
              ))}
            </div>
          </details>

          <div className="mt-4 border-t border-ink/[.08] pt-3 text-sm">
            <div className="mb-1 flex items-center justify-between">
              <span className="font-medium text-ink-2">{t.liveCheck}</span>
              <SourceTag live>{t.real}</SourceTag>
            </div>
            {!weather && <p className="text-ink-3">{t.askingWeather}</p>}
            {weather?.ok && (
              <p className="text-ink">
                {t.liveWeather(weather.temp ?? 0, weather.precipitation, weather.wind ?? 0)}
                <span className="block font-mono text-[11px] text-ink-3">Open-Meteo · {weather.time?.replace("T", " ")}</span>
              </p>
            )}
            {weather && !weather.ok && <p className="text-[#8a5512]">{t.weatherDown(weather.error ?? "")}</p>}
            <p className="mt-1 text-xs text-ink-3">{t.realAircraftHint}</p>
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen((o) => !o)}
        className="glass flex items-center gap-2.5 rounded-full py-2.5 pr-4 pl-3.5 text-sm font-semibold text-ink"
        aria-expanded={open}
      >
        <span className={`h-2.5 w-2.5 rounded-full ${s.clock.running ? "pulse bg-ok" : "bg-ink-3/50"}`} />
        {t.simulation}
        <span className="font-mono text-xs font-normal text-ink-3">
          {s.clock.running ? t.running(s.clock.speed) : started ? t.paused : t.ready}
        </span>
      </button>
    </div>
  );
}
