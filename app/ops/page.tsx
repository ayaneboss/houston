"use client";

import Link from "next/link";
import { useState } from "react";
import { dispatch, useHouston, useSyncStatus } from "@/lib/store";
import { formatTime, scenarioMinutes } from "@/lib/reducer";
import { jumpTo, useScenarioDriver } from "@/lib/player";
import { getScenario, toMinutes } from "@/lib/scenarios";
import { useNow } from "@/lib/useNow";
import { LANGS, type Clock, type EventType, type Lang, type SituationCard } from "@/lib/types";
import { Badge, Eyebrow, Logo } from "@/components/ui";

const TYPE_STYLE: Record<EventType, { dot: string; text: string }> = {
  flight: { dot: "bg-signal", text: "text-[#245f91]" },
  weather: { dot: "bg-[#2a9bb0]", text: "text-[#1d6f7f]" },
  traffic: { dot: "bg-flare", text: "text-[#8a5512]" },
  crowd: { dot: "bg-[#8a5cc2]", text: "text-[#64409a]" },
  schedule: { dot: "bg-ok", text: "text-[#1f6e4a]" },
};

function TypeTag({ type }: { type: EventType }) {
  const t = TYPE_STYLE[type];
  return (
    <span className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase ${t.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${t.dot}`} />
      {type}
    </span>
  );
}

/** Re-anchor the clock at "now" so speed or play/pause changes don't jump the time. */
function updateClock(clock: Clock, patch: Partial<Clock>) {
  const now = Date.now();
  dispatch({ type: "clock/set", clock: { anchorMinutes: scenarioMinutes(clock, now), anchorMs: now, ...patch } });
}

function Switch({ checked, onChange, children }: { checked: boolean; onChange: (on: boolean) => void; children: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-2 select-none">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className="relative h-5 w-9 shrink-0 rounded-full bg-ink/15 transition peer-checked:bg-signal peer-focus-visible:ring-2 peer-focus-visible:ring-signal/50 after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-4" />
      {children}
    </label>
  );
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
  const pending = s.cards.filter((c) => c.status === "pending").length;
  const live = sync.transport !== "supabase" || sync.connected;

  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 p-4 sm:p-6">
      {/* Mission bar: who we are, the clock, the controls */}
      <header className="glass flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-phi-5 px-6 py-4">
        <div className="flex items-center gap-4">
          <Link href="/" aria-label="Houston home">
            <Logo variant="icon" className="h-9" />
          </Link>
          <div>
            <Eyebrow>Houston · Mission control</Eyebrow>
            <h1 className="font-display text-lg font-semibold tracking-tight">{scenario.title}</h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`h-2.5 w-2.5 rounded-full ${s.clock.running ? "pulse bg-ok" : "bg-ink-3/50"}`}
            title={s.clock.running ? "Running" : "Paused"}
          />
          <span className="font-display text-5xl font-semibold tracking-tight tabular-nums" aria-label="Scenario clock">
            {time}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="glass-inset flex rounded-full p-1" role="group" aria-label="Speed">
            {([1, 10, 60] as const).map((sp) => (
              <button
                key={sp}
                onClick={() => setClock({ speed: sp })}
                className={`rounded-full px-3.5 py-1.5 font-mono text-sm transition ${
                  s.clock.speed === sp ? "bg-ink text-paper" : "text-ink-2 hover:bg-white/50"
                }`}
              >
                {sp}×
              </button>
            ))}
          </div>
          <button
            onClick={() => setClock({ running: !s.clock.running })}
            className="inline-flex w-28 items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-base font-semibold text-paper transition hover:bg-[#241d4d]"
          >
            <span aria-hidden className="text-xs">
              {s.clock.running ? "❚❚" : "▶"}
            </span>
            {s.clock.running ? "Pause" : "Start"}
          </button>
          <button
            onClick={() => dispatch({ type: "reset" })}
            className="glass-inset rounded-full px-4 py-3 text-sm font-medium text-ink-2 transition hover:bg-white/60"
          >
            Reset demo
          </button>
        </div>
      </header>

      {/* Timeline: click an event to jump just before it */}
      <section className="glass rounded-phi-5 px-6 py-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <Eyebrow>Tonight&apos;s timeline</Eyebrow>
          <div className="flex flex-wrap gap-6">
            <Switch checked={s.skipQuiet} onChange={(on) => dispatch({ type: "skipquiet/set", on })}>
              Demo mode: skip quiet time
            </Switch>
            <Switch checked={s.autoPause} onChange={(on) => dispatch({ type: "autopause/set", on })}>
              Pause on high-severity alerts
            </Switch>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="font-mono text-xs text-ink-3">{scenario.start}</span>
          <div className="relative h-2 flex-1 rounded-full bg-ink/[.07]">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-signal to-signal/70"
              style={{ width: pct(minutes) }}
            />
            {scenario.events.map((e) => (
              <span
                key={e.id}
                className="absolute top-1/2 h-3.5 w-0.5 -translate-y-1/2 rounded-full bg-ink/30"
                style={{ left: pct(toMinutes(e.t, e.day)) }}
              />
            ))}
            <span
              className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-flare shadow"
              style={{ left: pct(minutes) }}
            />
          </div>
          <span className="font-mono text-xs text-ink-3">{scenario.end}</span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {scenario.events.map((e) => {
            const fired = s.events.some((f) => f.id === e.id);
            return (
              <button
                key={e.id}
                title={`Jump to just before ${e.t}: ${e.title}`}
                onClick={() => jumpTo(s, toMinutes(e.t, e.day) - 1)}
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs transition ${
                  fired ? "bg-flare/20 ring-1 ring-flare/50" : "glass-inset hover:bg-white/60"
                }`}
              >
                <span className="font-mono font-medium text-ink">{e.t}</span>
                <TypeTag type={e.type} />
              </button>
            );
          })}
        </div>
      </section>

      <section className="grid flex-1 items-start gap-5 lg:grid-cols-3">
        <div className="glass rounded-phi-5 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold tracking-tight">Signals</h2>
            <span className="font-mono text-xs text-ink-3">{s.events.length} in</span>
          </div>
          {s.events.length === 0 && <p className="text-sm text-ink-3">Quiet. Press Start to run the night.</p>}
          <ul className="divide-y divide-ink/[.07]">
            {[...s.events].reverse().map((e) => (
              <li key={e.id} className="rise py-3 text-sm leading-snug first:pt-0">
                <div className="mb-1 flex items-center gap-3">
                  <span className="font-mono text-xs text-ink-3">{e.t}</span>
                  <TypeTag type={e.type} />
                </div>
                <div className="text-ink">{e.title}</div>
              </li>
            ))}
          </ul>
        </div>

        <div className="glass rounded-phi-5 p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold tracking-tight">Situation cards</h2>
            {pending > 0 && (
              <Badge tone="flare" pulse>
                {pending} need{pending === 1 ? "s" : ""} a decision
              </Badge>
            )}
          </div>
          {cards.length === 0 && <p className="text-sm text-ink-3">Nothing needs a decision.</p>}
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

      <footer className="flex justify-between px-2 font-mono text-xs text-ink-3">
        <span className="inline-flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${live ? "bg-ok" : "pulse bg-flare"}`} />
          {sync.transport === "supabase"
            ? `${sync.connected ? "LIVE" : "connecting"} · Supabase room "${sync.room}"`
            : "local tabs (no Supabase keys)"}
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
  const done = c.status === "approved";
  const sevTone = c.severity === "high" ? "alert" : c.severity === "medium" ? "flare" : "neutral";

  return (
    <article className={`glass-inset rise rounded-phi-4 p-5 transition ${done ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="font-mono text-xs text-ink-3">detected {c.detected_at}</span>
          <h3 className="font-display mt-0.5 text-lg leading-snug font-semibold tracking-tight">{c.title}</h3>
        </div>
        <span className="flex shrink-0 flex-wrap justify-end gap-1.5">
          {internal && <Badge tone="signal">ops only</Badge>}
          {done ? (
            <Badge tone="ok">{internal ? "done" : "sent"}</Badge>
          ) : (
            <Badge tone={sevTone} pulse={c.severity === "high"}>
              {c.severity}
            </Badge>
          )}
        </span>
      </div>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{c.what_happened}</p>

      {c.status === "pending" && (
        <>
          <ul className="mt-4 space-y-1.5 text-sm">
            {c.options.map((o) => (
              <li
                key={o.label}
                className={`flex items-start gap-2 rounded-phi-3 px-3 py-2 ${
                  o.recommended ? "bg-flare/15 font-medium text-ink ring-1 ring-flare/45" : "text-ink-2"
                }`}
              >
                <span className={o.recommended ? "text-[#b8741f]" : "text-ink-3"}>{o.recommended ? "★" : "·"}</span>
                <span className="flex-1">{o.label}</span>
                {o.recommended && (
                  <span className="shrink-0 text-[11px] font-semibold tracking-wide text-[#8a5512] uppercase">
                    recommended
                  </span>
                )}
              </li>
            ))}
          </ul>

          {c.security_note && (
            <p className="mt-3 rounded-phi-3 bg-signal/10 px-3 py-2 text-sm text-[#1f4f78]">
              <span className="mr-1.5 font-semibold">Security</span>
              {c.security_note}
            </p>
          )}

          {c.message && (
            <div className="mt-4 rounded-phi-3 border border-white/50 bg-white/45 p-4">
              <div className="mb-3 flex flex-wrap items-center gap-1">
                {LANGS.map((l) => (
                  <button
                    key={l}
                    onClick={() => setLang(l)}
                    className={`rounded-phi-2 px-2 py-1 font-mono text-[11px] font-medium uppercase transition ${
                      lang === l ? "bg-ink text-paper" : "text-ink-2 hover:bg-ink/[.06]"
                    }`}
                  >
                    {l}
                  </button>
                ))}
                <span className="ml-auto text-xs text-ink-3">→ {c.channels.join(" · ")}</span>
              </div>
              <p className="text-[15px] leading-relaxed text-ink">{c.message[lang]}</p>
              {c.wall && (
                <p className="mt-3 border-t border-ink/[.08] pt-3 text-sm text-ink-2">
                  <span className="mr-2 rounded-phi-1 bg-ink px-1.5 py-0.5 font-mono text-[10px] font-semibold text-flare">
                    WALL
                  </span>
                  {c.wall[lang]}
                </p>
              )}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button
              disabled={blocked}
              onClick={() =>
                dispatch({ type: "card/approve", id: c.id, sent_at: time, sent_min: minute, nowMs: Date.now() })
              }
              className={`rounded-full px-6 py-3 text-base font-semibold transition disabled:cursor-not-allowed disabled:bg-ink/10 disabled:text-ink-3 disabled:shadow-none ${
                internal
                  ? "bg-ink text-paper hover:bg-[#241d4d]"
                  : "bg-flare text-ink shadow-[0_1rem_2rem_-1rem_rgb(232_164_79/.9)] hover:bg-[#eeb162]"
              }`}
            >
              {internal ? "Acknowledge · on it" : "Approve & send everywhere"}
            </button>
            {c.needs_artist_ok && (
              <span
                className={`inline-flex items-center gap-2 text-sm font-medium ${c.artist_ok ? "text-[#1f6e4a]" : "text-[#8a5512]"}`}
              >
                {!c.artist_ok && <span className="pulse h-2 w-2 rounded-full bg-flare" />}
                {c.artist_ok ? "✓ Artist team OK received" : "Waiting for the artist team's OK…"}
              </span>
            )}
          </div>
        </>
      )}
      {done && sentAt && (
        <p className="mt-2 text-sm text-[#1f6e4a]">
          Sent {sentAt} to {c.channels.join(", ")} in 5 languages
        </p>
      )}
      {done && internal && <p className="mt-2 text-sm text-[#245f91]">Acknowledged by ops</p>}
    </article>
  );
}
