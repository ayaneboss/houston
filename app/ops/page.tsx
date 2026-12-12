"use client";

import { dispatch, useHouston } from "@/lib/store";
import { formatTime, scenarioMinutes } from "@/lib/reducer";
import { useNow } from "@/lib/useNow";
import { TEST_CARD, TEST_EVENT } from "@/lib/fixtures";

export default function Ops() {
  const s = useHouston();
  const now = useNow();
  const time = formatTime(scenarioMinutes(s.clock, now || s.clock.anchorMs));

  const toggleClock = () =>
    dispatch({
      type: "clock/set",
      clock: s.clock.running
        ? { running: false, anchorMinutes: scenarioMinutes(s.clock), anchorMs: Date.now() }
        : { running: true, anchorMinutes: s.clock.anchorMinutes, anchorMs: Date.now() },
    });

  const fireTest = () => {
    dispatch({ type: "event/fire", event: TEST_EVENT });
    dispatch({ type: "card/add", card: TEST_CARD });
  };

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <p className="font-mono text-xs tracking-[0.3em] text-orange-400">HOUSTON · OPS</p>
          <h1 className="text-xl font-semibold">Beach, Please! 2027 · Saturday</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-4xl tabular-nums" data-testid="clock">{time}</span>
          <span className="rounded bg-zinc-800 px-2 py-1 font-mono text-xs">{s.clock.speed}×</span>
          <button onClick={toggleClock} className="rounded-md bg-zinc-100 px-3 py-2 text-sm font-medium text-black">
            {s.clock.running ? "Pause" : "Start"}
          </button>
          <button
            onClick={() => dispatch({ type: "reset" })}
            className="rounded-md border border-zinc-700 px-3 py-2 text-sm"
          >
            Reset demo
          </button>
        </div>
      </header>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-zinc-800 p-4">
          <h2 className="mb-3 text-sm font-medium text-zinc-400">Signals</h2>
          {s.events.length === 0 && <p className="text-sm text-zinc-500">No events yet.</p>}
          <ul className="space-y-2">
            {s.events.map((e, i) => (
              <li key={i} className="text-sm">
                <span className="font-mono text-orange-400">{e.t}</span>{" "}
                <span className="uppercase text-zinc-500">{e.type}</span> {e.title}
              </li>
            ))}
          </ul>
          <button onClick={fireTest} className="mt-4 rounded-md border border-orange-500 px-3 py-2 text-sm text-orange-300">
            Fire test event
          </button>
        </div>

        <div className="rounded-xl border border-zinc-800 p-4 lg:col-span-2">
          <h2 className="mb-3 text-sm font-medium text-zinc-400">Situation cards</h2>
          {s.cards.length === 0 && <p className="text-sm text-zinc-500">Nothing needs a decision.</p>}
          <div className="space-y-4">
            {s.cards.map((c) => (
              <article key={c.id} className="rounded-lg bg-zinc-900 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-medium">{c.title}</h3>
                  <span
                    className={`rounded px-2 py-0.5 text-xs uppercase ${
                      c.status === "approved" ? "bg-emerald-900 text-emerald-300" : "bg-red-900 text-red-200"
                    }`}
                  >
                    {c.status === "approved" ? "sent" : c.severity}
                  </span>
                </div>
                <p className="mt-2 text-sm text-zinc-400">{c.what_happened}</p>
                <ul className="mt-3 space-y-1 text-sm">
                  {c.options.map((o) => (
                    <li key={o.label}>
                      {o.recommended ? "★ " : "· "}
                      {o.label}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 rounded bg-black/40 p-2 text-sm">{c.message.en}</p>
                {c.needs_artist_ok && c.status === "pending" && (
                  <p className="mt-2 text-xs text-amber-400">Needs the artist team&apos;s OK before sending.</p>
                )}
                {c.status === "pending" && (
                  <button
                    onClick={() => dispatch({ type: "card/approve", id: c.id, sent_at: time })}
                    className="mt-3 rounded-md bg-orange-500 px-4 py-2 text-sm font-semibold text-black"
                  >
                    Approve &amp; send to {c.channels.join(", ")}
                  </button>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="mt-auto font-mono text-xs text-zinc-600">state v{s.version}</footer>
    </main>
  );
}
