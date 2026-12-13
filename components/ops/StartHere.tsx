"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dispatch, roomHref, useSyncStatus } from "@/lib/store";
import { scenarioMinutes } from "@/lib/reducer";
import { jumpTo } from "@/lib/player";
import { toMinutes } from "@/lib/scenarios";
import { qrPath } from "@/lib/qr";
import { useT } from "@/lib/i18n";
import type { HoustonState, Scenario } from "@/lib/types";

/** The moments a first-time visitor can start from (scenario event ids). */
const MOMENTS = ["e1b", "e4", "e7"];

const noop = () => () => {};
const useOrigin = () => useSyncExternalStore(noop, () => window.location.origin, () => "");

/** A QR code for a link, drawn as one SVG path (lib/qr.ts). */
export function QrCode({ url, className = "" }: { url: string; className?: string }) {
  if (!url) return <div className={className} />;
  const { d, size } = qrPath(url);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={className} shapeRendering="crispEdges" role="img" aria-label={url}>
      <rect width={size} height={size} fill="#fff" />
      <path d={d} fill="#0b1530" />
    </svg>
  );
}

/**
 * The phone QR code, always one click away in the header (the first-run guide that also shows
 * it goes away once the night produces its first card).
 */
export function PhoneQrButton({ align = "left" }: { align?: "left" | "right" }) {
  const t = useT();
  const sync = useSyncStatus();
  const origin = useOrigin();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const phone = origin ? `${origin}${roomHref("/phone", sync.room)}` : "";
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", close);
    window.addEventListener("pointerdown", close);
    return () => {
      window.removeEventListener("keydown", close);
      window.removeEventListener("pointerdown", close);
    };
  }, [open]);
  return (
    <span ref={box} className="relative inline-block">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex items-center gap-1 rounded-full bg-ink/[.06] px-2.5 py-0.5 font-medium text-ink transition hover:bg-ink/[.1]"
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden fill="currentColor">
          <path d="M1 1h6v6H1zm2 2v2h2V3zm6-2h6v6H9zm2 2v2h2V3zM1 9h6v6H1zm2 2v2h2v-2zm6-2h2v2H9zm4 0h2v2h-2zm-2 2h2v2h-2zm-2 2h2v2H9zm4 0h2v2h-2z" />
        </svg>
        {t.qrButton}
      </button>
      {open && (
        <span
          role="dialog"
          aria-label={t.scanTitle}
          className={`absolute top-full z-40 mt-2 block w-60 rounded-phi-4 border border-white/70 bg-[#f6f6f8]/[.98] p-3 text-left shadow-[0_2rem_4rem_-1.5rem_rgb(20_15_45/.45)] backdrop-blur-xl ${align === "right" ? "right-0" : "left-0"}`}
        >
          <QrCode url={phone} className="block w-full rounded-phi-3" />
          <span className="mt-2 block text-sm font-semibold text-ink">{t.scanTitle}</span>
          <span className="mt-0.5 block text-xs leading-snug text-ink-3">{t.scanText}</span>
          {phone && (
            <a href={phone} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs font-medium text-signal hover:underline">
              {t.phoneLink} ↗
            </a>
          )}
        </span>
      )}
    </span>
  );
}

/**
 * What a first-time visitor sees before the night has produced a card: what this is, one
 * button that plays the night, three moments to start from, and a QR code that turns their
 * own phone into a visitor's phone in this room.
 */
export function StartHere({ s, scenario, minutes }: { s: HoustonState; scenario: Scenario; minutes: number }) {
  const t = useT();
  const sync = useSyncStatus();
  const origin = useOrigin();
  const phone = origin ? `${origin}${roomHref("/phone", sync.room)}` : "";
  const nextCard = scenario.events.find((e) => e.card && toMinutes(e.t, e.day) > minutes);

  const play = (from?: number) => {
    if (from !== undefined) jumpTo(s, from);
    dispatch({ type: "skipquiet/set", on: true });
    dispatch({ type: "autopause/set", on: true });
    const now = Date.now();
    dispatch({ type: "clock/set", clock: { running: true, speed: 60, anchorMinutes: from ?? scenarioMinutes(s.clock, now), anchorMs: now } });
  };

  return (
    <div className="glass-inset rise flex flex-col gap-5 rounded-phi-4 p-5 sm:flex-row sm:items-start">
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-lg font-semibold tracking-tight">{t.startTitle}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{t.startLead}</p>
        {s.clock.running ? (
          <p className="mt-4 inline-flex items-center gap-2 font-mono text-sm text-ink">
            <span className="pulse h-2.5 w-2.5 rounded-full bg-ok" />
            {t.playing(s.clock.speed, nextCard?.t)}
          </p>
        ) : (
          <>
            <button
              onClick={() => play()}
              className="mt-4 rounded-full bg-flare px-6 py-3 text-base font-semibold text-ink shadow-[0_1rem_2rem_-1rem_rgb(232_164_79/.9)] transition hover:bg-[#eeb162]"
            >
              {t.playNight}
            </button>
            <p className="mt-4 text-xs text-ink-3">{t.orJump}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {MOMENTS.map((id) => {
                const e = scenario.events.find((x) => x.id === id);
                if (!e) return null;
                return (
                  <button
                    key={id}
                    onClick={() => play(toMinutes(e.t, e.day) - 1)}
                    className="rounded-full bg-white/60 px-3 py-1.5 text-sm text-ink transition hover:bg-white"
                  >
                    <span className="font-mono text-xs text-ink-3">{e.t}</span> {t.jumpLabels[id]}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-3 sm:w-44 sm:flex-col sm:items-stretch sm:text-center">
        <QrCode url={phone} className="h-28 w-28 shrink-0 rounded-phi-3 sm:h-auto sm:w-full" />
        <div>
          <p className="text-sm font-semibold text-ink">{t.scanTitle}</p>
          <p className="mt-0.5 text-xs leading-snug text-ink-3">{t.scanText}</p>
          {phone && (
            <a href={phone} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs font-medium text-signal hover:underline">
              {t.phoneLink} ↗
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
