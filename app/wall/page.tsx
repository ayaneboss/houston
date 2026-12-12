"use client";

import { useHouston } from "@/lib/store";
import { useReachReport } from "@/lib/reach";
import { formatTime, scenarioMinutes } from "@/lib/reducer";
import { wallContent } from "@/lib/live";
import { useNow } from "@/lib/useNow";
import { LANGS } from "@/lib/types";
import { Logo } from "@/components/ui";

const NOW = { ro: "ACUM", en: "NOW", bg: "СЕГА", hu: "MOST", de: "JETZT" } as const;
const NEXT = { ro: "URMEAZĂ", en: "NEXT", bg: "СЛЕДВА", hu: "KÖVETKEZIK", de: "DANACH" } as const;
/** shown instead of a set time when the artist isn't on site in time (a swap nobody approved) */
const LATE = { ro: "ÎNTÂRZIE", en: "DELAYED", bg: "ЗАКЪСНЯВА", hu: "KÉSIK", de: "VERSPÄTET" } as const;

// The LED wall: a fresh message (short wall version, cycling 5 languages) or Now / Next.
// Stays dark on purpose: it is a stage screen seen at night.
export default function Wall() {
  const s = useHouston();
  useReachReport("wall", s.broadcasts);
  const now = useNow(1000);
  const minutes = scenarioMinutes(s.clock, now || s.clock.anchorMs);
  const content = wallContent(s, minutes);
  const lang = LANGS[Math.floor(now / 4000) % LANGS.length];

  return (
    <main className="relative flex flex-1 flex-col overflow-hidden bg-ink p-8 text-paper sm:p-12">
      {/* Stage glow in brand colours */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(60rem 30rem at 50% 115%, rgb(63 136 197 / .35), transparent 70%), radial-gradient(40rem 24rem at 100% -10%, rgb(232 164 79 / .18), transparent 70%)",
        }}
      />

      <div className="relative flex items-center justify-between font-mono text-sm tracking-[0.2em] text-paper/50">
        <span>BEACH, PLEASE! · MAIN STAGE</span>
        <span className="font-display text-2xl tracking-normal text-paper/80 tabular-nums">{formatTime(minutes)}</span>
      </div>

      <div className="relative flex flex-1 items-center justify-center text-center">
        {content.kind === "message" && (
          <div key={content.broadcast.card_id + lang} className="rise">
            <p className="font-mono text-lg tracking-[0.4em] text-flare">{lang.toUpperCase()}</p>
            <p className="font-display mt-6 max-w-6xl text-5xl leading-[1.1] font-bold tracking-tight md:text-7xl">
              {(content.broadcast.wall ?? content.broadcast.message)[lang]}
            </p>
          </div>
        )}
        {content.kind === "nownext" && (
          <div className="rise space-y-12" key={lang}>
            {content.now && (
              <div>
                <p className="font-mono text-xl tracking-[0.4em] text-flare">
                  {NOW[lang]}
                  {content.now.late && ` · ${LATE[lang]}`}
                </p>
                <p className={`font-display mt-3 text-7xl font-bold tracking-tight md:text-9xl ${content.now.late ? "text-paper/45" : ""}`}>
                  {content.now.artist}
                </p>
              </div>
            )}
            {content.next && (
              <div>
                <p className="font-mono text-lg tracking-[0.4em] text-paper/45">{NEXT[lang]}</p>
                <p className="font-display mt-2 text-4xl font-semibold text-paper/80 md:text-5xl">
                  {content.next.artist}{" "}
                  <span className={`font-mono ${content.next.late ? "text-flare" : "text-signal"}`}>
                    {content.next.late ? LATE[lang] : content.next.time}
                  </span>
                </p>
              </div>
            )}
          </div>
        )}
        {content.kind === "idle" && (
          <p className="font-display text-6xl font-bold tracking-tight text-paper/15">BEACH, PLEASE! 2027</p>
        )}
      </div>

      <div className="relative flex items-center justify-between">
        <Logo tone="dark" className="h-8 opacity-60" />
        <div className="flex gap-2 font-mono text-xs">
          {LANGS.map((l) => (
            <span
              key={l}
              className={`rounded-full px-2.5 py-1 transition ${l === lang ? "bg-flare text-ink" : "text-paper/40"}`}
            >
              {l.toUpperCase()}
            </span>
          ))}
        </div>
        <span className="w-[142px]" aria-hidden />
      </div>
    </main>
  );
}
