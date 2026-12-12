"use client";

import { useState } from "react";
import { useHouston } from "@/lib/store";
import { getScenario } from "@/lib/scenarios";
import { LANGS, type Lang } from "@/lib/types";

const PLAN_LABELS: Record<Lang, { title: string; leave: string; park: string; gate: string; exit: string }> = {
  ro: { title: "Planul tău", leave: "Pleacă din", park: "Parcare", gate: "Poarta", exit: "Plecare din parcare" },
  en: { title: "Your plan", leave: "Leave", park: "Parking", gate: "Gate", exit: "Your exit wave" },
  bg: { title: "Твоят план", leave: "Тръгни от", park: "Паркинг", gate: "Вход", exit: "Твоята вълна за изход" },
  hu: { title: "A terved", leave: "Indulás", park: "Parkoló", gate: "Kapu", exit: "Kijutási hullámod" },
  de: { title: "Dein Plan", leave: "Abfahrt", park: "Parkplatz", gate: "Tor", exit: "Deine Ausfahrt-Welle" },
};

export default function Phone() {
  const s = useHouston();
  const [lang, setLang] = useState<Lang>("en");
  const scenario = getScenario(s.scenario);
  const v = scenario.visitor;
  const L = PLAN_LABELS[lang];
  const pushes = s.broadcasts.filter((b) => b.channels.includes("push"));
  const arrivalSent = s.cards.some((c) => c.id === "c1" && c.status === "approved");
  const exitSent = s.cards.some((c) => c.id === "c5" && c.status === "approved");
  const myWave = scenario.exit_waves.find((w) => w.zone === v.parking);

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="flex h-[780px] w-[380px] max-w-full flex-col overflow-hidden rounded-[44px] border-8 border-zinc-800 bg-zinc-950">
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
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
          {(arrivalSent || exitSent) && (
            <div className="rounded-2xl border border-orange-500/40 bg-orange-500/10 p-4">
              <div className="text-xs tracking-wide text-orange-300 uppercase">{L.title}</div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                {exitSent && myWave ? (
                  <div className="col-span-3">
                    <div className="text-xs text-zinc-400">{L.exit}</div>
                    <div className="font-mono text-2xl">
                      {myWave.zone} · {myWave.at}
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <div className="text-xs text-zinc-400">
                        {L.leave} {v.origin}
                      </div>
                      <div className="font-mono text-xl">{v.leave_at}</div>
                    </div>
                    <div>
                      <div className="text-xs text-zinc-400">{L.park}</div>
                      <div className="font-mono text-xl">{v.parking}</div>
                    </div>
                    <div>
                      <div className="text-xs text-zinc-400">{L.gate}</div>
                      <div className="font-mono text-xl">{v.gate}</div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {pushes.length === 0 && (
            <p className="mt-10 text-center text-sm text-zinc-500">No updates yet. Enjoy the show.</p>
          )}
          {[...pushes].reverse().map((b) => (
            <div key={b.card_id} className="rounded-2xl bg-zinc-800/80 p-4">
              <div className="flex justify-between text-xs text-zinc-400">
                <span>HOUSTON · LIVE</span>
                <span className="font-mono">{b.sent_at}</span>
              </div>
              <p className="mt-2 text-[15px] leading-snug">{b.message[lang]}</p>
            </div>
          ))}
        </div>
        <div className="border-t border-zinc-800 p-3 text-center text-xs text-zinc-500">Ask Houston · coming next</div>
      </div>
    </main>
  );
}
