"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// Scroll-scrubbed hero, the lapz.io way: a tall section with a sticky full-screen video whose
// currentTime follows the scroll position (eased each frame). The file is encoded all-keyframe
// (ffmpeg -g 1) and loaded whole as a blob, so any frame can be shown instantly.

const SRC = { lg: "/hero/nova-story.mp4", sm: "/hero/nova-story-sm.mp4", poster: "/hero/nova-story.jpg" };
const SCROLL_VH = 900; // ~41 s of video over 9 screens of scrolling
const EASE = 0.12;

/** Captions keyed to seconds in the video. */
const BEATS = [
  { from: 1.5, to: 7, k: "19:45 · Milan", t: "The headliner's jet hasn't taken off." },
  { from: 8, to: 17, k: "Watching the flight", t: "Houston sees the set won't be made, long before the crowd does." },
  { from: 18, to: 26, k: "One decision", t: "It drafts the fix: swap with the 00:30 act. Ops approves with one tap." },
  { from: 27, to: 34, k: "Everyone, at once", t: "Stage screens, phones and the bot update in five languages." },
  { from: 35, to: 41.5, k: "No panic", t: "150,000 people know before anyone has to ask." },
];

const RM = "(prefers-reduced-motion: reduce)";
const subRM = (cb: () => void) => {
  const m = window.matchMedia(RM);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

export function ScrollVideo() {
  const reduced = useSyncExternalStore(subRM, () => window.matchMedia(RM).matches, () => false);
  const section = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(0);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(41.3);

  // Load the whole file first: seeking a streamed file stutters.
  useEffect(() => {
    const url = window.matchMedia("(max-width: 767px)").matches ? SRC.sm : SRC.lg;
    const ctl = new AbortController();
    let objectUrl = "";
    (async () => {
      try {
        const res = await fetch(url, { signal: ctl.signal });
        const total = Number(res.headers.get("content-length")) || 0;
        const reader = res.body!.getReader();
        const parts: BlobPart[] = [];
        let got = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          parts.push(value);
          got += value.length;
          if (total) setLoaded(got / total);
        }
        objectUrl = URL.createObjectURL(new Blob(parts, { type: "video/mp4" }));
        setSrc(objectUrl);
        setLoaded(1);
      } catch {
        if (!ctl.signal.aborted) setSrc(url); // fall back to streaming
      }
    })();
    return () => {
      ctl.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);

  // Each frame: read scroll progress, ease the video toward it.
  useEffect(() => {
    if (reduced || !src) return;
    let raf = 0;
    let cur = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const el = section.current;
      const v = video.current;
      if (!el || !v || !v.duration) return;
      const r = el.getBoundingClientRect();
      const range = r.height - window.innerHeight;
      const p = range > 0 ? Math.min(1, Math.max(0, -r.top / range)) : 0;
      const target = p * (v.duration - 0.05);
      const next = cur + (target - cur) * EASE;
      if (Math.abs(next - cur) < 0.002 && Math.abs(target - cur) < 0.002) return;
      cur = Math.abs(target - next) < 0.002 ? target : next;
      if (!v.seeking) v.currentTime = cur;
      setT(cur);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced, src]);

  if (reduced)
    return (
      <section id="top" aria-label="Houston in 40 seconds" className="px-4 pt-6">
        <video
          src={SRC.lg}
          poster={SRC.poster}
          controls
          playsInline
          muted
          className="mx-auto w-full max-w-6xl rounded-phi-5 shadow-xl"
        />
      </section>
    );

  const progress = t / dur;
  const introOut = Math.min(1, t / 1.4);

  return (
    <section
      ref={section}
      id="top"
      aria-label="Houston in 40 seconds: scroll to play"
      className="relative -mt-[74px]"
      style={{ height: `${SCROLL_VH}vh` }}
    >
      <div className="sticky top-0 h-svh overflow-hidden bg-[#eef1f7]">
        <video
          ref={video}
          src={src ?? undefined}
          poster={SRC.poster}
          muted
          playsInline
          preload="auto"
          onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
          className="absolute inset-0 h-full w-full object-cover"
          aria-hidden
        />
        {/* soft wash so the copy stays readable over the white world */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/70 via-transparent to-white/40" />

        {/* Intro: fades as soon as the video starts moving */}
        <div
          className="absolute inset-x-0 top-[22%] px-6 text-center"
          style={{ opacity: 1 - introOut, transform: `translateY(${-introOut * 40}px)` }}
        >
          <p className="font-mono text-xs tracking-[0.28em] text-ink-3 uppercase">Live mission control for festivals</p>
          <h1 className="font-display mx-auto mt-5 max-w-4xl text-5xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-7xl">
            Every signal. <span className="text-signal">One response.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-ink-2 text-balance">
            Scroll to watch one night at NIBIRU go wrong, and Houston fix it in one click.
          </p>
        </div>

        {/* Captions */}
        {BEATS.map((b) => {
          const a = Math.max(0, Math.min(1, (t - b.from) / 0.6, (b.to - t) / 0.6));
          return (
            <div
              key={b.k}
              className="glass absolute bottom-[10%] left-1/2 w-[min(36rem,calc(100%-2rem))] -translate-x-1/2 rounded-phi-4 bg-white/75 px-6 py-4 sm:left-10 sm:translate-x-0"
              style={{ opacity: a, transform: `translateY(${(1 - a) * 16}px)`, pointerEvents: "none" }}
              aria-hidden={a === 0}
            >
              <p className="font-mono text-[11px] tracking-[0.24em] text-signal uppercase">{b.k}</p>
              <p className="font-display mt-1.5 text-xl leading-snug font-semibold text-balance sm:text-2xl">{b.t}</p>
            </div>
          );
        })}

        {/* Scroll cue + progress */}
        <div
          className="absolute bottom-6 left-1/2 -translate-x-1/2 font-mono text-[11px] tracking-[0.28em] text-ink-3 uppercase"
          style={{ opacity: 1 - introOut }}
        >
          {loaded < 1 ? `Loading ${Math.round(loaded * 100)}%` : "Scroll ↓"}
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-ink/5">
          <div className="h-full bg-signal transition-[width] duration-100" style={{ width: `${progress * 100}%` }} />
        </div>
        <p className="absolute right-4 bottom-3 font-mono text-[10px] tracking-wider text-ink-3/80 uppercase">
          Simulation · AI-assisted animation
        </p>
      </div>
    </section>
  );
}
