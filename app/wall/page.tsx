"use client";

import { useHouston } from "@/lib/store";
import { formatTime, scenarioMinutes } from "@/lib/reducer";
import { wallContent } from "@/lib/live";
import { useNow } from "@/lib/useNow";
import { LANGS } from "@/lib/types";

const NOW = { ro: "ACUM", en: "NOW", bg: "СЕГА", hu: "MOST", de: "JETZT" } as const;
const NEXT = { ro: "URMEAZĂ", en: "NEXT", bg: "СЛЕДВА", hu: "KÖVETKEZIK", de: "DANACH" } as const;

// The LED wall: a fresh message (short wall version, cycling 5 languages) or Now / Next.
export default function Wall() {
  const s = useHouston();
  const now = useNow(1000);
  const minutes = scenarioMinutes(s.clock, now || s.clock.anchorMs);
  const content = wallContent(s, minutes);
  const lang = LANGS[Math.floor(now / 4000) % LANGS.length];

  return (
    <main className="flex flex-1 flex-col bg-black p-10">
      <div className="flex justify-between font-mono text-sm text-zinc-500">
        <span>BEACH, PLEASE! · MAIN STAGE</span>
        <span className="tabular-nums">{formatTime(minutes)}</span>
      </div>
      <div className="flex flex-1 items-center justify-center text-center">
        {content.kind === "message" && (
          <div key={content.broadcast.card_id + lang}>
            <p className="font-mono text-lg tracking-[0.4em] text-orange-400">{lang.toUpperCase()}</p>
            <p className="mt-6 max-w-6xl text-5xl leading-tight font-bold md:text-7xl">
              {(content.broadcast.wall ?? content.broadcast.message)[lang]}
            </p>
          </div>
        )}
        {content.kind === "nownext" && (
          <div className="space-y-10" key={lang}>
            {content.now && (
              <div>
                <p className="font-mono text-xl tracking-[0.4em] text-orange-400">{NOW[lang]}</p>
                <p className="mt-2 text-7xl font-bold md:text-8xl">{content.now.artist}</p>
              </div>
            )}
            {content.next && (
              <div>
                <p className="font-mono text-lg tracking-[0.4em] text-zinc-500">{NEXT[lang]}</p>
                <p className="mt-2 text-4xl font-semibold text-zinc-300 md:text-5xl">
                  {content.next.artist} <span className="font-mono text-zinc-500">{content.next.time}</span>
                </p>
              </div>
            )}
          </div>
        )}
        {content.kind === "idle" && <p className="text-6xl font-bold tracking-tight text-zinc-800">BEACH, PLEASE! 2027</p>}
      </div>
      <div className="flex justify-center gap-3 font-mono text-xs text-zinc-600">
        {LANGS.map((l) => (
          <span key={l} className={l === lang ? "text-orange-400" : ""}>
            {l.toUpperCase()}
          </span>
        ))}
      </div>
    </main>
  );
}
