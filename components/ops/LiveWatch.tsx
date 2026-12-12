"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n";
import { dispatch } from "@/lib/store";
import { DEMO_RULES, FESTIVAL_RULES, findWeather, weatherCard, type ForecastHour } from "@/lib/watch";

// The strip at the top of "Needs a decision": Houston watching real data right now. Every 5 min it
// reads the real Costinești forecast and raises a card when a festival rule is crossed. On by
// default; "demo thresholds" lowers the rules so a live card can be shown on a calm day.

const ON = "houston.live.on";
const DEMO = "houston.live.demo";
const EVT = "houston-live-prefs";
const sub = (cb: () => void) => {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVT, cb);
    window.removeEventListener("storage", cb);
  };
};
const usePref = (key: string, dflt: boolean) =>
  useSyncExternalStore(
    sub,
    () => {
      const v = localStorage.getItem(key);
      return v == null ? dflt : v === "1";
    },
    () => dflt,
  );
const setPref = (key: string, on: boolean) => {
  localStorage.setItem(key, on ? "1" : "0");
  window.dispatchEvent(new Event(EVT));
};

type Check = { at: string; hours: ForecastHour[]; raised: number } | { at: string; error: true };

export function LiveWatch() {
  const t = useT();
  const on = usePref(ON, false); // off until ops turns it on: real alerts would mix into the fictional night
  const demo = usePref(DEMO, false);
  const [last, setLast] = useState<Check | null>(null);

  const check = useCallback(async () => {
    const at = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" });
    try {
      const d = await fetch("/api/live/weather").then((r) => r.json());
      if (!d.ok || !Array.isArray(d.hours)) throw new Error("no forecast");
      const rules = demo ? DEMO_RULES : FESTIVAL_RULES;
      const now = Date.now();
      const found = findWeather(d.hours, now, rules);
      for (const f of found) {
        const made = weatherCard(f, rules, demo, now);
        if (made) dispatch({ type: "card/add", card: made.card, event: made.event, nowMs: now });
      }
      setLast({ at, hours: d.hours.filter((h: ForecastHour) => h.ms > now - 3_600_000).slice(0, 3), raised: found.length });
    } catch {
      setLast({ at, error: true });
    }
  }, [demo]);

  useEffect(() => {
    if (!on) return;
    const first = setTimeout(check, 0);
    const id = setInterval(check, 5 * 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [on, check]);

  return (
    <div className="mb-4 rounded-phi-3 border border-white/50 bg-white/40 px-3 py-2.5 text-[13px]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold tracking-[0.18em] text-ink-2 uppercase">
          <span className={`h-2 w-2 rounded-full ${on ? "pulse bg-ok" : "bg-ink/20"}`} />
          {t.liveWatch}
        </span>
        <label className="flex cursor-pointer items-center gap-1 text-ink-2">
          <input type="checkbox" checked={on} onChange={(e) => setPref(ON, e.target.checked)} />
          {t.liveOn}
        </label>
        <label className="flex cursor-pointer items-center gap-1 text-ink-2">
          <input type="checkbox" checked={demo} onChange={(e) => setPref(DEMO, e.target.checked)} />
          {t.liveDemo}
        </label>
        {on && (
          <button onClick={check} className="ml-auto rounded-full bg-ink/[.07] px-2.5 py-0.5 text-[12px] font-semibold hover:bg-ink/[.12]">
            {t.liveCheckNow}
          </button>
        )}
      </div>
      {!on ? (
        <p className="mt-1 text-ink-3">{t.liveOffNote}</p>
      ) : (
        last && (
          <p className="mt-1 text-ink-2">
            {"error" in last ? (
              <span className="text-[#8a5512]">{t.liveErr}</span>
            ) : (
              <>
                <span className="text-ink-3">{t.liveForecast}: </span>
                {last.hours.map((h) => `${h.t} ${Math.round(h.temp)}° · ${t.rainWord} ${h.prob}% · ${t.gustsWord} ${Math.round(h.gust)} km/h`).join("  |  ")}
                <span className={`ml-2 font-medium ${last.raised ? "text-[#a82e22]" : "text-[#1f6e4a]"}`}>
                  → {last.raised ? t.liveRaised(last.raised) : t.liveNothing}
                </span>
              </>
            )}
            <span className="ml-2 font-mono text-[11px] text-ink-3">{t.liveChecked(last.at)}</span>
          </p>
        )
      )}
      {on && <p className="mt-1 text-[12px] text-ink-3">{t.liveFlights}</p>}
    </div>
  );
}
