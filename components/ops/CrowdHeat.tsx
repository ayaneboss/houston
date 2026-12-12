"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createWorld, PHONE_SHARE, setPresence, setScene, step, zoneStats, type Scene, type World } from "@/lib/crowd/sim";
import { WORLD, ZONES, type ZoneId } from "@/lib/crowd/site";
import { draw, type HeatMode } from "@/components/crowd/draw";
import { crowdOnSite } from "@/lib/festival";
import { sceneFor } from "@/lib/crowd/day";
import { useT, useUiLang } from "@/lib/i18n";
import type { HoustonState } from "@/lib/types";
import { Badge } from "@/components/ui";
import { Panel } from "./bits";

// The /crowd heat map, following the ops day. The scene comes from the scenario clock (evening
// crowd, the rush before the headliner, the storm, the exit at 05:30), the head count from the
// day's arrivals curve, and Houston's guidance is on only once ops approved the matching card:
// approve the storm or exit card and the people on the map start following it.

const WATCH: ZoneId[] = ["front", "main", "orbit", "dome", "food", "market", "bars", "garden"];
const ZONE_RO: Record<ZoneId, string> = {
  main: "Main Stage",
  front: "Fața Main Stage",
  orbit: "Orbit Stage",
  dome: "Sala Arena",
  food: "Berăria NIBIRU",
  market: "Arcadele Promenadei",
  bars: "Baruri",
  garden: "Grădina Planet",
};

type Snap = { scene: Scene; houston: boolean; zones: { z: ZoneId; d: number }[] };

export function CrowdHeat({ s, minutes }: { s: HoustonState; minutes: number }) {
  const t = useT();
  const ui = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<World | null>(null);
  const [heat, setHeat] = useState<HeatMode>("est");
  const [snap, setSnap] = useState<Snap | null>(null);

  const { scene, houston } = sceneFor(s, minutes);
  const people = Math.round(crowdOnSite(s, minutes) * 1000);
  const simSpeed = s.clock.running ? s.clock.speed : 0; // sim seconds per real second = scenario min per real min
  const live = useRef({ scene, houston, people, simSpeed, heat });
  const placed = useRef(-1); // head count last applied to the world

  // follow the day: change scene / guidance when they change, keep the head count in step
  useEffect(() => {
    const w = (worldRef.current ??= createWorld(7, scene, houston));
    live.current = { scene, houston, people, simSpeed, heat };
    const fresh = w.scene !== scene || w.houston !== houston || placed.current < 0;
    if (fresh) {
      w.houston = houston;
      setScene(w, scene);
      setPresence(w, people); // at the exit: the people still here when the last set ends are the ones who leave
      placed.current = people;
    } else if (scene !== "exit" && Math.abs(people - placed.current) >= 2000) {
      setPresence(w, people);
      placed.current = people;
    }
  }, [scene, houston, people, simSpeed, heat]);

  // simulation + drawing; skips the work (not the frame) while the panel is off screen
  useEffect(() => {
    let raf = 0;
    let visible = true;
    let last = performance.now();
    let lastSnap = 0;
    let frame = 0;
    // one callback can carry several queued changes: the last one is the current state
    const io = new IntersectionObserver((es) => (visible = es[es.length - 1].isIntersecting));
    if (wrapRef.current) io.observe(wrapRef.current);
    const loop = (now: number) => {
      const w = worldRef.current;
      const o = live.current;
      if (!w || !visible) {
        last = now;
        raf = requestAnimationFrame(loop);
        return;
      }
      let simDt = Math.min(0.1, (now - last) / 1000) * o.simSpeed;
      last = now;
      while (simDt > 0) {
        const d = Math.min(2, simDt);
        step(w, d);
        simDt -= d;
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
        draw(ctx, w, width, { heat: o.heat, phones: true, selected: null, frame: frame++ });
      }
      if (now - lastSnap > 1000) {
        lastSnap = now;
        const zones = WATCH.map((z) => {
          const st = zoneStats(w, z);
          return { z, d: o.heat === "actual" ? st.actualDensity : st.estDensity };
        }).sort((a, b) => b.d - a.d);
        setSnap({ scene: w.scene, houston: w.houston, zones: zones.slice(0, 3) });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const zoneName = (z: ZoneId) => (ui === "ro" ? ZONE_RO[z] : ZONES[z].name);
  const guided = scene === "storm" || scene === "exit";

  return (
    <Panel
      title={t.crowdTitle}
      right={
        <span className="flex items-center gap-2">
          <Badge tone={scene === "storm" || scene === "exit" ? "flare" : "neutral"}>{t.crowdScene[scene]}</Badge>
          {guided && <Badge tone={houston ? "ok" : "alert"}>{houston ? t.crowdGuided : t.crowdUnguided}</Badge>}
        </span>
      }
    >
      <div ref={wrapRef} className="overflow-hidden rounded-phi-4">
        <canvas ref={canvasRef} className="block w-full" aria-label={t.crowdTitle} />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-xs text-ink-2">
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-ink/30" /> {t.crowdDot}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-signal" /> {t.crowdPhones(Math.round(PHONE_SHARE * 100))}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-10 rounded-full bg-gradient-to-r from-signal/40 via-flare/70 to-alert" /> {t.crowdScale}
          </span>
        </span>
        <span className="flex items-center gap-1">
          {(["est", "actual"] as const).map((m) => (
            <button
              key={m}
              onClick={() => {
                setHeat(m);
                live.current.heat = m;
              }}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${heat === m ? "bg-signal text-white" : "bg-white/50 text-ink-2"}`}
            >
              {m === "est" ? t.crowdEst : t.crowdActual}
            </button>
          ))}
        </span>
      </div>
      {snap && (
        <p className="mt-2 text-sm text-ink-2">
          <span className="text-ink-3">{t.crowdBusiest}: </span>
          {snap.zones.map((z, i) => (
            <span key={z.z} className={z.d >= 4 ? "font-semibold text-[#a82e22]" : ""}>
              {i > 0 && " · "}
              {zoneName(z.z)} {z.d.toLocaleString(t.locale, { maximumFractionDigits: 1 })}/m²
            </span>
          ))}
        </p>
      )}
      <p className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-ink-3">
        <span>{t.crowdNote}</span>
        <Link href="/crowd" className="font-medium text-signal hover:underline">
          {t.crowdFull}
        </Link>
      </p>
    </Panel>
  );
}
