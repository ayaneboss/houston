"use client";

import { useHouston } from "@/lib/store";
import { formatTime, scenarioMinutes } from "@/lib/reducer";
import { useNow } from "@/lib/useNow";
import { LANGS } from "@/lib/types";

// The LED wall cycles the latest message through all five languages.
export default function Wall() {
  const s = useHouston();
  const now = useNow(1000);
  const latest = s.broadcasts.at(-1);
  const lang = LANGS[Math.floor(now / 4000) % LANGS.length];

  return (
    <main className="flex flex-1 flex-col bg-black p-10">
      <div className="flex justify-between font-mono text-sm text-zinc-500">
        <span>BEACH, PLEASE! · MAIN STAGE</span>
        <span className="tabular-nums">{formatTime(scenarioMinutes(s.clock, now || s.clock.anchorMs))}</span>
      </div>
      <div className="flex flex-1 items-center justify-center text-center">
        {latest ? (
          <div key={latest.card_id + lang}>
            <p className="font-mono text-lg tracking-[0.4em] text-orange-400">{lang.toUpperCase()}</p>
            <p className="mt-6 max-w-5xl text-5xl font-bold leading-tight md:text-7xl">{latest.message[lang]}</p>
          </div>
        ) : (
          <p className="text-6xl font-bold tracking-tight text-zinc-800">BEACH, PLEASE! 2027</p>
        )}
      </div>
    </main>
  );
}
