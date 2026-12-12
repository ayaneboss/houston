"use client";

import { useState } from "react";
import { useHouston } from "@/lib/store";
import { LANGS, type Lang } from "@/lib/types";

export default function Phone() {
  const s = useHouston();
  const [lang, setLang] = useState<Lang>("en");

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="flex h-[780px] w-[380px] max-w-full flex-col overflow-hidden rounded-[44px] border-8 border-zinc-800 bg-zinc-950">
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <span className="font-semibold">Beach, Please!</span>
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as Lang)}
            className="rounded bg-zinc-800 px-2 py-1 text-sm"
            aria-label="Language"
          >
            {LANGS.map((l) => (
              <option key={l} value={l}>
                {l.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-4">
          {s.broadcasts.length === 0 && (
            <p className="mt-10 text-center text-sm text-zinc-500">No updates yet. Enjoy the show.</p>
          )}
          {[...s.broadcasts].reverse().map((b) => (
            <div key={b.card_id} className="rounded-2xl bg-zinc-800/80 p-4">
              <div className="flex justify-between text-xs text-zinc-400">
                <span>HOUSTON · LIVE UPDATE</span>
                <span className="font-mono">{b.sent_at}</span>
              </div>
              <p className="mt-2 text-[15px] leading-snug">{b.message[lang]}</p>
            </div>
          ))}
        </div>
        <div className="border-t border-zinc-800 p-3 text-center text-xs text-zinc-500">Chat bot arrives in step 5</div>
      </div>
    </main>
  );
}
