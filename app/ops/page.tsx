"use client";

import { useState } from "react";
import { dispatch, useHouston, useSyncStatus } from "@/lib/store";
import { formatTime, scenarioMinutes } from "@/lib/reducer";
import { jumpTo, useScenarioDriver } from "@/lib/player";
import { getScenario, toMinutes } from "@/lib/scenarios";
import { useNow } from "@/lib/useNow";
import { LANGS, type Clock, type EventType, type Lang, type SituationCard } from "@/lib/types";

const TYPE_COLOR: Record<EventType, string> = {
  flight: "text-sky-400",
  weather: "text-cyan-300",
  traffic: "text-amber-400",
  crowd: "text-fuchsia-400",
  schedule: "text-emerald-400",
};

/** Re-anchor the clock at "now" so speed or play/pause changes don't jump the time. */
function updateClock(clock: Clock, patch: Partial<Clock>) {
  const now = Date.now();
  dispatch({ type: "clock/set", clock: { anchorMinutes: scenarioMinutes(clock, now), anchorMs: now, ...patch } });
}

export default function Ops() {
  useScenarioDriver();
  const s = useHouston();
  const sync = useSyncStatus();
  const now = useNow();
  const scenario = getScenario(s.scenario);
  const minutes = scenarioMinutes(s.clock, now || s.clock.anchorMs);
  const time = formatTime(minutes);

  const setClock = (patch: Partial<Clock>) => updateClock(s.clock, patch);

  const startMin = toMinutes(scenario.start);
  const endMin = toMinutes(scenario.end);
  const pct = (m: number) => `${Math.min(100, Math.max(0, ((m - startMin) / (endMin - startMin)) * 100))}%`;

  const cards = [...s.cards].sort(
    (a, b) => Number(a.status === "approved") - Number(b.status === "approved") || s.cards.indexOf(b) - s.cards.indexOf(a),
  );

  return (
    <main className="flex flex-1 flex-col gap-5 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <p className="font-mono text-xs tracking-[0.3em] text-orange-400">HOUSTON · MISSION CONTROL</p>
          <h1 className="text-xl font-semibold">{scenario.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 font-mono text-5xl tabular-nums" aria-label="Scenario clock">
            {time}
          </span>
          {([1, 10, 60] as const).map((sp) => (
            <button
              key={sp}
              onClick={() => setClock({ speed: sp })}
              className={`rounded px-2 py-1 font-mono text-xs ${s.clock.speed === sp ? "bg-orange-500 text-black" : "bg-zinc-800"}`}
            >
              {sp}×
            </button>
          ))}
          <button
            onClick={() => setClock({ running: !s.clock.running })}
            className="ml-2 w-20 rounded-md bg-zinc-100 px-3 py-2 text-sm font-semibold text-black"
          >
            {s.clock.running ? "Pause" : "Start"}
          </button>
          <button onClick={() => dispatch({ type: "reset" })} className="rounded-md border border-zinc-700 px-3 py-2 text-sm">
            Reset demo
          </button>
        </div>
      </header>

      {/* Timeline: click an event to jump just before it */}
      <section className="rounded-xl border border-zinc-800 p-4">
        <div className="mb-2 flex justify-between text-xs text-zinc-500">
          <span>{scenario.start}</span>
          <div className="flex gap-5">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={s.skipQuiet}
                onChange={(e) => dispatch({ type: "skipquiet/set", on: e.target.checked })}
              />
              Demo mode: skip quiet time
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={s.autoPause}
                onChange={(e) => dispatch({ type: "autopause/set", on: e.target.checked })}
              />
              Pause on high-severity alerts
            </label>
          </div>
          <span>{scenario.end}</span>
        </div>
        <div className="relative h-2 rounded bg-zinc-800">
          <div className="absolute inset-y-0 left-0 rounded bg-orange-500/60" style={{ width: pct(minutes) }} />
          {scenario.events.map((e) => (
            <span
              key={e.id}
              className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 bg-zinc-400"
              style={{ left: pct(toMinutes(e.t, e.day)) }}
            />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {scenario.events.map((e) => {
            const fired = s.events.some((f) => f.id === e.id);
            return (
              <button
                key={e.id}
                title={`Jump to just before ${e.t}: ${e.title}`}
                onClick={() => jumpTo(s, toMinutes(e.t, e.day) - 1)}
                className={`rounded-full border px-2.5 py-1 text-xs ${
                  fired ? "border-orange-500/60 bg-orange-500/15 text-orange-200" : "border-zinc-700 text-zinc-400 hover:border-orange-400"
                }`}
              >
                <span className="font-mono">{e.t}</span> <span className={TYPE_COLOR[e.type]}>{e.type}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="grid flex-1 gap-5 lg:grid-cols-3">
        <div className="rounded-xl border border-zinc-800 p-4">
          <h2 className="mb-3 text-sm font-medium text-zinc-400">Signals</h2>
          {s.events.length === 0 && <p className="text-sm text-zinc-500">Quiet. Press Start to run the night.</p>}
          <ul className="space-y-3">
            {[...s.events].reverse().map((e) => (
              <li key={e.id} className="text-sm leading-snug">
                <span className="font-mono text-zinc-400">{e.t}</span>{" "}
                <span className={`font-mono text-xs uppercase ${TYPE_COLOR[e.type]}`}>{e.type}</span>
                <div>{e.title}</div>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-zinc-800 p-4 lg:col-span-2">
          <h2 className="mb-3 text-sm font-medium text-zinc-400">Situation cards</h2>
          {cards.length === 0 && <p className="text-sm text-zinc-500">Nothing needs a decision.</p>}
          <div className="space-y-4">
            {cards.map((c) => (
              <Card
                key={c.id}
                card={c}
                time={time}
                minute={Math.floor(minutes)}
                sentAt={s.broadcasts.find((b) => b.card_id === c.id)?.sent_at}
              />
            ))}
          </div>
        </div>
      </section>

      <footer className="flex justify-between font-mono text-xs text-zinc-600">
        <span>
          {sync.transport === "supabase"
            ? `${sync.connected ? "● LIVE" : "○ connecting"} · Supabase room "${sync.room}"`
            : "● local tabs (no Supabase keys)"}
        </span>
        <span>state v{s.version}</span>
      </footer>
    </main>
  );
}

function Card({ card: c, time, minute, sentAt }: { card: SituationCard; time: string; minute: number; sentAt?: string }) {
  const [lang, setLang] = useState<Lang>("en");
  const blocked = c.needs_artist_ok && !c.artist_ok;
  const internal = c.channels.length === 0 || !c.message;
  const sev =
    c.status === "approved"
      ? "bg-emerald-900 text-emerald-300"
      : c.severity === "high"
        ? "bg-red-900 text-red-200"
        : c.severity === "medium"
          ? "bg-amber-900 text-amber-200"
          : "bg-zinc-800 text-zinc-300";

  return (
    <article className={`rounded-lg p-4 ${c.status === "approved" ? "bg-zinc-900/40 opacity-70" : "bg-zinc-900"}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="font-mono text-xs text-zinc-500">detected {c.detected_at}</span>
          <h3 className="font-medium">{c.title}</h3>
        </div>
        <span className="flex shrink-0 gap-1">
          {internal && <span className="rounded bg-sky-950 px-2 py-0.5 text-xs text-sky-300 uppercase">ops only</span>}
          <span className={`rounded px-2 py-0.5 text-xs uppercase ${sev}`}>
            {c.status === "approved" ? (internal ? "done" : "sent") : c.severity}
          </span>
        </span>
      </div>
      <p className="mt-2 text-sm text-zinc-400">{c.what_happened}</p>

      {c.status === "pending" && (
        <>
          <ul className="mt-3 space-y-1 text-sm">
            {c.options.map((o) => (
              <li key={o.label} className={o.recommended ? "text-orange-300" : "text-zinc-400"}>
                {o.recommended ? "★ " : "· "}
                {o.label}
                {o.recommended && <span className="ml-1 text-xs text-zinc-500">(recommended)</span>}
              </li>
            ))}
          </ul>
          {c.security_note && <p className="mt-3 text-sm text-cyan-300">{c.security_note}</p>}
          {c.message && (
            <div className="mt-3 rounded bg-black/40 p-3">
              <div className="mb-2 flex gap-1">
                {LANGS.map((l) => (
                  <button
                    key={l}
                    onClick={() => setLang(l)}
                    className={`rounded px-1.5 py-0.5 font-mono text-[11px] uppercase ${lang === l ? "bg-zinc-200 text-black" : "bg-zinc-800"}`}
                  >
                    {l}
                  </button>
                ))}
                <span className="ml-auto text-xs text-zinc-500">→ {c.channels.join(" · ")}</span>
              </div>
              <p className="text-sm">{c.message[lang]}</p>
              {c.wall && (
                <p className="mt-2 border-t border-zinc-800 pt-2 text-xs text-zinc-400">
                  <span className="font-mono text-orange-400">WALL</span> {c.wall[lang]}
                </p>
              )}
            </div>
          )}
          {c.needs_artist_ok && (
            <p className={`mt-2 text-xs ${c.artist_ok ? "text-emerald-400" : "text-amber-400"}`}>
              {c.artist_ok ? "✓ Artist team OK received" : "Waiting for the artist team's OK…"}
            </p>
          )}
          <button
            disabled={blocked}
            onClick={() =>
              dispatch({ type: "card/approve", id: c.id, sent_at: time, sent_min: minute, nowMs: Date.now() })
            }
            className={`mt-3 rounded-md px-4 py-2 text-sm font-semibold text-black disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400 ${
              internal ? "bg-sky-400" : "bg-orange-500"
            }`}
          >
            {internal ? "Acknowledge · on it" : "Approve & send everywhere"}
          </button>
        </>
      )}
      {c.status === "approved" && sentAt && (
        <p className="mt-2 text-xs text-emerald-400">
          Sent {sentAt} to {c.channels.join(", ")} in 5 languages
        </p>
      )}
      {c.status === "approved" && internal && <p className="mt-2 text-xs text-sky-300">Acknowledged by ops</p>}
    </article>
  );
}
