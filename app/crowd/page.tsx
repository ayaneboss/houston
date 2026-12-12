"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  NAMES,
  PHONE_SHARE,
  SCENES,
  clockLabel,
  createWorld,
  setHouston,
  setScene,
  step,
  zoneStats,
  type Scene,
  type World,
} from "@/lib/crowd/sim";
import { DESTINATIONS, GATES, WORLD, ZONES, type GateId, type ZoneId } from "@/lib/crowd/site";
import { Badge, Eyebrow, Logo } from "@/components/ui";
import { Panel, SourceTag } from "@/components/ops/bits";
import { TRACK_COLORS, draw, type HeatMode } from "@/components/crowd/draw";

// One simulated world per page, kept outside React; the UI reads snapshots of it.
let world: World | null = null;
const getWorld = () => (world ??= createWorld(7, "evening", true));

const SPEEDS = [10, 30, 60] as const;
const WATCH: ZoneId[] = ["front", "main", "orbit", "dome", "food"];

function snapshot(w: World) {
  return {
    scene: w.scene,
    houston: w.houston,
    clock: clockLabel(w),
    onSite: w.onSite,
    phones: w.phonesOnSite,
    zones: WATCH.map((z) => ({ z, ...zoneStats(w, z) })),
    alerts: w.alerts,
    queues: (Object.keys(GATES) as GateId[]).map((g) => ({
      g,
      people: w.queues[g].length * 50,
      wait: w.queues[g].length / GATES[g].capacity,
      worst: w.worstWait[g],
    })),
    results: { ...w.results },
    exitDone: w.exitDone,
    sos: w.sos ? { arrivedAt: w.sos.arrivedAt, laneOpen: w.sos.laneOpen, t: w.t } : null,
    rain: w.rain,
    tracked: w.agents
      .filter((a) => a.tracked !== undefined)
      .map((a) => ({ i: a.tracked!, dest: DESTINATIONS[a.dest].name, note: a.note, state: a.state, gate: a.gate, zone: a.zone }))
      .sort((p, q) => p.i - q.i),
  };
}
type Snap = ReturnType<typeof snapshot>;

export default function Crowd() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [snap, setSnap] = useState<Snap | null>(null);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(30);
  const [heat, setHeat] = useState<HeatMode>("est");
  const [phones, setPhones] = useState(true);
  const [selected, setSelected] = useState<number | null>(0);
  const opts = useRef({ running, speed, heat, phones, selected });

  useEffect(() => {
    opts.current = { running, speed, heat, phones, selected };
  }, [running, speed, heat, phones, selected]);

  // simulation + drawing loop
  useEffect(() => {
    const w = getWorld();
    let raf = 0;
    let last = performance.now();
    let lastSnap = 0;
    let frame = 0;
    const loop = (now: number) => {
      const o = opts.current;
      const realDt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (o.running) {
        let simDt = realDt * o.speed;
        while (simDt > 0) {
          const d = Math.min(2, simDt);
          step(w, d);
          simDt -= d;
        }
      }
      const c = canvasRef.current;
      const wrap = wrapRef.current;
      if (c && wrap) {
        const width = wrap.clientWidth;
        const height = (width * (WORLD.y1 - WORLD.y0)) / (WORLD.x1 - WORLD.x0);
        const dpr = window.devicePixelRatio || 1;
        if (c.width !== Math.round(width * dpr)) {
          c.width = Math.round(width * dpr);
          c.height = Math.round(height * dpr);
          c.style.height = `${height}px`;
        }
        const ctx = c.getContext("2d")!;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        draw(ctx, w, width, { heat: o.heat, phones: o.phones, selected: o.selected, frame: frame++ });
      }
      if (now - lastSnap > 400) {
        lastSnap = now;
        setSnap(snapshot(w));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const go = useCallback((s: Scene) => {
    setScene(getWorld(), s);
    setRunning(true);
    setSnap(snapshot(getWorld()));
  }, []);

  const toggleHouston = (on: boolean) => {
    setHouston(getWorld(), on);
    setSnap(snapshot(getWorld()));
  };

  const onCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const w = getWorld();
    const rect = e.currentTarget.getBoundingClientRect();
    const k = rect.width / (WORLD.x1 - WORLD.x0);
    const mx = (e.clientX - rect.left) / k + WORLD.x0;
    const my = (e.clientY - rect.top) / k + WORLD.y0;
    let best: number | null = null;
    let bd = 18 / k;
    for (const a of w.agents)
      if (a.tracked !== undefined && a.state !== "gone") {
        const d = Math.hypot(a.x - mx, a.y - my);
        if (d < bd) {
          bd = d;
          best = a.tracked;
        }
      }
    if (best !== null) setSelected(best);
  };

  const sel = snap?.tracked.find((t) => t.i === selected) ?? null;

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 p-4 sm:p-6">
      <header className="glass flex flex-wrap items-center justify-between gap-4 rounded-phi-5 px-6 py-4">
        <div className="flex items-center gap-4">
          <Link href="/" aria-label="Houston home">
            <Logo variant="icon" className="h-9" />
          </Link>
          <div>
            <Eyebrow>Houston · Crowd on site</Eyebrow>
            <h1 className="font-display text-lg font-semibold tracking-tight">
              Where people are, estimated from phones · guiding each one to the best way out
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-5">
          {snap && (
            <span className="text-right">
              <span className="block font-display text-4xl leading-none font-semibold tabular-nums">{snap.clock}</span>
              <span className="font-mono text-[11px] tracking-wider text-ink-3 uppercase">{SCENES[snap.scene].label}</span>
            </span>
          )}
        </div>
      </header>

      <div className="grid items-start gap-4 xl:grid-cols-12">
        <section className="glass rounded-phi-5 p-3 xl:col-span-8">
          <div ref={wrapRef} className="overflow-hidden rounded-phi-4">
            <canvas ref={canvasRef} onClick={onCanvasClick} className="block w-full cursor-pointer" aria-label="Festival site map with crowd" />
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-2 pt-3 text-xs text-ink-2">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-ink/30" /> 1 dot = 50 people
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-signal" /> has the app, location on ({Math.round(PHONE_SHARE * 100)}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-flare ring-2 ring-white" /> 20 visitors we follow (click one)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-10 rounded-full bg-gradient-to-r from-signal/40 via-flare/70 to-alert" /> people per m²: 0.5 → 4+
            </span>
          </div>
        </section>

        <div className="flex flex-col gap-4 xl:col-span-4">
          <Panel title="Scenes" right={snap && <Badge tone={snap.houston ? "ok" : "neutral"}>{snap.houston ? "with Houston" : "without Houston"}</Badge>}>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(SCENES) as Scene[]).map((s) => (
                <button
                  key={s}
                  onClick={() => go(s)}
                  className={`rounded-phi-3 px-3 py-2 text-left text-sm font-semibold transition ${
                    snap?.scene === s ? "bg-ink text-paper" : "bg-white/50 text-ink hover:bg-white/80"
                  }`}
                >
                  {SCENES[s].label}
                  <span className={`block font-mono text-[10px] font-normal ${snap?.scene === s ? "text-paper/60" : "text-ink-3"}`}>
                    {String(Math.floor((SCENES[s].clock % 1440) / 60)).padStart(2, "0")}:{String(SCENES[s].clock % 60).padStart(2, "0")}
                  </span>
                </button>
              ))}
            </div>
            {snap && <p className="mt-3 text-sm text-ink-2">{SCENES[snap.scene].blurb}</p>}

            <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-full bg-ink/[.05] p-1">
              {[true, false].map((on) => (
                <button
                  key={String(on)}
                  onClick={() => toggleHouston(on)}
                  className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
                    snap?.houston === on ? (on ? "bg-flare text-ink" : "bg-ink text-paper") : "text-ink-2"
                  }`}
                >
                  {on ? "With Houston" : "Without Houston"}
                </button>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <button onClick={() => setRunning((r) => !r)} className="rounded-full bg-ink px-4 py-1.5 font-semibold text-paper">
                {running ? "❚❚ Pause" : "▶ Play"}
              </button>
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={`rounded-full px-3 py-1.5 font-mono text-xs ${speed === s ? "bg-ink/80 text-paper" : "bg-white/50 text-ink-2"}`}
                >
                  {s}×
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-ink-3">Heat map</span>
              {(
                [
                  ["est", "Houston's estimate"],
                  ["actual", "Actual crowd"],
                  ["off", "Off"],
                ] as [HeatMode, string][]
              ).map(([m, l]) => (
                <button
                  key={m}
                  onClick={() => setHeat(m)}
                  className={`rounded-full px-3 py-1 text-xs font-medium ${heat === m ? "bg-signal text-white" : "bg-white/50 text-ink-2"}`}
                >
                  {l}
                </button>
              ))}
              <label className="ml-auto flex items-center gap-1.5 text-xs text-ink-2">
                <input type="checkbox" checked={phones} onChange={(e) => setPhones(e.target.checked)} /> highlight phones
              </label>
            </div>
          </Panel>

          {snap && (
            <Panel title="What Houston sees" right={<SourceTag>simulated</SourceTag>}>
              <p className="text-sm text-ink-2">
                {snap.phones.toLocaleString("en")} phones reporting · gate scans say {snap.onSite.toLocaleString("en")} on site → 1 phone ≈{" "}
                {snap.phones ? (snap.onSite / snap.phones).toFixed(1) : "–"} people
              </p>
              <table className="mt-3 w-full text-sm">
                <thead>
                  <tr className="text-left font-mono text-[10.5px] tracking-wider text-ink-3 uppercase">
                    <th className="pb-1 font-medium">Area</th>
                    <th className="pb-1 text-right font-medium">Estimate</th>
                    <th className="pb-1 text-right font-medium">Actual</th>
                    <th className="pb-1 text-right font-medium">per m²</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/[.06]">
                  {snap.zones.map((z) => {
                    const err = z.actual ? Math.round(((z.estimate - z.actual) / z.actual) * 100) : 0;
                    const hot = z.estDensity >= 4;
                    return (
                      <tr key={z.z}>
                        <td className="py-1.5 text-ink">{ZONES[z.z].name}</td>
                        <td className="py-1.5 text-right font-semibold tabular-nums">{z.estimate.toLocaleString("en")}</td>
                        <td className="py-1.5 text-right text-ink-2 tabular-nums">
                          {z.actual.toLocaleString("en")}
                          <span className={`ml-1 font-mono text-[10.5px] ${Math.abs(err) > 20 ? "text-[#a82e22]" : "text-ink-3"}`}>
                            {err > 0 ? "+" : ""}
                            {err}%
                          </span>
                        </td>
                        <td className={`py-1.5 text-right font-mono tabular-nums ${hot ? "font-semibold text-[#a82e22]" : "text-ink-2"}`}>
                          {z.estDensity.toFixed(1)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-ink-3">Above 4 people/m² Houston acts, and asks for a camera check before anything drastic.</p>
            </Panel>
          )}

          {snap?.scene === "exit" && (
            <Panel title="Gates">
              <div className="grid grid-cols-2 gap-2">
                {snap.queues.map((q) => (
                  <div key={q.g} className={`rounded-phi-3 px-3 py-2 ${q.wait > 15 ? "bg-alert/12" : "bg-white/45"}`}>
                    <p className="text-sm font-semibold">Gate {GATES[q.g].short}</p>
                    <p className="font-mono text-xs text-ink-2">
                      {q.people.toLocaleString("en")} queuing · {Math.round(q.wait)} min
                    </p>
                    <p className="font-mono text-[10.5px] text-ink-3">worst so far {Math.round(q.worst)} min</p>
                  </div>
                ))}
              </div>
              {(snap.results.with || snap.results.without) && (
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  {(["without", "with"] as const).map((k) => (
                    <div key={k} className={`rounded-phi-3 px-3 py-2 ${k === "with" ? "bg-ok/10" : "bg-ink/[.05]"}`}>
                      <p className="font-semibold">{k === "with" ? "With Houston" : "Without Houston"}</p>
                      {snap.results[k] ? (
                        <p className="text-ink-2">
                          empty after {snap.results[k]!.lastOutMin} min · worst wait {snap.results[k]!.worstWaitMin} min
                        </p>
                      ) : (
                        <p className="text-ink-3">run it to compare</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          )}

          {snap && snap.alerts.length > 0 && (
            <Panel title="Houston">
              <ul className="space-y-2 text-sm">
                {snap.alerts.map((a, i) => (
                  <li key={i} className="rise flex gap-2">
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        a.tone === "alert" ? "bg-alert" : a.tone === "flare" ? "bg-flare" : a.tone === "ok" ? "bg-ok" : "bg-signal"
                      }`}
                    />
                    <span className="text-ink">{a.text}</span>
                  </li>
                ))}
              </ul>
              {snap.sos && snap.sos.arrivedAt === null && (
                <p className="mt-2 font-mono text-xs text-ink-3">medics en route · {Math.floor(snap.sos.t / 60)}:{String(Math.round(snap.sos.t % 60)).padStart(2, "0")}</p>
              )}
            </Panel>
          )}
        </div>
      </div>

      {snap && (
        <section className="grid gap-4 xl:grid-cols-12">
          <Panel title="The 20 visitors we follow" className="xl:col-span-8">
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-5">
              {snap.tracked.map((t) => (
                <button
                  key={t.i}
                  onClick={() => setSelected(t.i)}
                  className={`flex items-center gap-2 rounded-phi-3 px-2.5 py-1.5 text-left text-sm transition ${
                    selected === t.i ? "bg-ink text-paper" : "bg-white/45 hover:bg-white/75"
                  }`}
                >
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                    style={{ background: TRACK_COLORS[t.i % TRACK_COLORS.length] }}
                  >
                    {NAMES[t.i][0]}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{NAMES[t.i]}</span>
                    <span className={`block truncate text-[11px] ${selected === t.i ? "text-paper/60" : "text-ink-3"}`}>
                      {t.state === "gone" ? "out" : t.state === "queue" ? `at Gate ${GATES[t.gate!].short}` : t.zone ? ZONES[t.zone].name : "walking"}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </Panel>

          {/* What the selected visitor's phone shows */}
          <div className="xl:col-span-4">
            {sel && (
              <div className="mx-auto w-full max-w-[320px] rounded-[2.6rem] bg-ink p-2.5 shadow-[0_2rem_4rem_-2rem_rgb(20_15_45/.6)]">
                <div className="rounded-[2.1rem] bg-paper px-5 pt-6 pb-7">
                  <div className="mb-4 flex items-center justify-between">
                    <Logo variant="icon" className="h-6" />
                    <span className="font-mono text-xs text-ink-3">{snap.clock}</span>
                  </div>
                  <p className="text-xs text-ink-3">Hi {NAMES[sel.i]} · going home by</p>
                  <p className="font-display text-lg leading-tight font-semibold">{sel.dest}</p>
                  <div className="mt-4 rounded-phi-4 bg-white/80 p-4 ring-1 ring-ink/[.06]">
                    <p className="text-[11px] font-semibold tracking-wider text-[#8a5512] uppercase">Houston says</p>
                    <p className="mt-1 text-[15px] leading-snug">
                      {sel.note ??
                        (sel.state === "walk"
                          ? `On your way to ${sel.zone ? ZONES[sel.zone].name : "your spot"}. Quietest path shown.`
                          : `Enjoy ${sel.zone ? ZONES[sel.zone].name : "the show"}. We'll tell you if anything changes.`)}
                    </p>
                  </div>
                  {sel.gate && snap.scene === "exit" && (
                    <p className="mt-3 text-sm text-ink-2">
                      Exit: <span className="font-semibold text-ink">{GATES[sel.gate].name}</span>
                    </p>
                  )}
                  {snap.rain && <p className="mt-3 text-sm text-[#245f91]">Rain over the site · covered areas shown in blue</p>}
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
