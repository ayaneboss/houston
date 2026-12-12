"use client";

import { useState } from "react";
import { useHouston } from "@/lib/store";
import { formatTime, scenarioMinutes } from "@/lib/reducer";
import { planFor, type PlanStage } from "@/lib/live";
import { getScenario } from "@/lib/scenarios";
import { useNow } from "@/lib/useNow";
import { LANGS, type Lang } from "@/lib/types";

type Labels = {
  title: string;
  leave: (origin: string) => string;
  park: string;
  gate: string;
  enroute: string;
  eta: string;
  rain: string;
  headliner: string;
  next: string;
  car: string;
  exitWait: string;
  exitGo: string;
  empty: string;
};

const L: Record<Lang, Labels> = {
  ro: {
    title: "Planul tău",
    leave: (o) => `Pleacă din ${o}`,
    park: "Parcare",
    gate: "Poarta",
    enroute: "Pe drum",
    eta: "Sosire",
    rain: "Plouă: adăpostește-te în sala Arena, Berăria sau arcadele Promenadei",
    headliner: "Headliner",
    next: "Urmează",
    car: "Mașina ta",
    exitWait: "Valul tău de plecare",
    exitGo: "Zona ta pleacă acum",
    empty: "Nicio noutate încă. Distracție plăcută!",
  },
  en: {
    title: "Your plan",
    leave: (o) => `Leave ${o}`,
    park: "Parking",
    gate: "Gate",
    enroute: "On your way",
    eta: "Arrive",
    rain: "Rain: shelter in the Arena hall, Berăria or Promenade arcades",
    headliner: "Headliner",
    next: "Next",
    car: "Your car",
    exitWait: "Your exit wave",
    exitGo: "Your zone is leaving now",
    empty: "No updates yet. Enjoy the show.",
  },
  bg: {
    title: "Твоят план",
    leave: (o) => `Тръгни от ${o}`,
    park: "Паркинг",
    gate: "Вход",
    enroute: "На път",
    eta: "Пристигане",
    rain: "Дъжд: подслон в зала Arena, Berăria или арките на Променадата",
    headliner: "Хедлайнер",
    next: "Следва",
    car: "Колата ти",
    exitWait: "Твоята вълна за изход",
    exitGo: "Твоята зона тръгва сега",
    empty: "Все още няма новини. Приятно шоу!",
  },
  hu: {
    title: "A terved",
    leave: (o) => `Indulás: ${o}`,
    park: "Parkoló",
    gate: "Kapu",
    enroute: "Úton vagy",
    eta: "Érkezés",
    rain: "Eső: menj az Arena csarnokba, a Berăriába vagy a sétány árkádjai alá",
    headliner: "Főfellépő",
    next: "Következik",
    car: "Az autód",
    exitWait: "A kijutási hullámod",
    exitGo: "A zónád most indul",
    empty: "Még nincs újdonság. Jó szórakozást!",
  },
  de: {
    title: "Dein Plan",
    leave: (o) => `Abfahrt ${o}`,
    park: "Parkplatz",
    gate: "Tor",
    enroute: "Unterwegs",
    eta: "Ankunft",
    rain: "Regen: Schutz in der Arena-Halle, Berăria oder den Promenaden-Arkaden",
    headliner: "Headliner",
    next: "Danach",
    car: "Dein Auto",
    exitWait: "Deine Ausfahrt-Welle",
    exitGo: "Deine Zone fährt jetzt los",
    empty: "Noch keine Neuigkeiten. Viel Spaß!",
  },
};

export default function Phone() {
  const s = useHouston();
  const now = useNow(500);
  const [lang, setLang] = useState<Lang>("en");
  const minutes = scenarioMinutes(s.clock, now || s.clock.anchorMs);
  const plan = planFor(s, minutes);
  const origin = getScenario(s.scenario).visitor.origin;
  const pushes = s.broadcasts.filter((b) => b.channels.includes("push"));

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
          {plan && <PlanCard plan={plan} t={L[lang]} origin={origin} />}
          {pushes.length === 0 && <p className="mt-10 text-center text-sm text-zinc-500">{L[lang].empty}</p>}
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

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-zinc-400">{label}</div>
      <div className="font-mono text-xl">{value}</div>
    </div>
  );
}

function PlanCard({ plan, t, origin }: { plan: PlanStage; t: Labels; origin: string }) {
  return (
    <div className="rounded-2xl border border-orange-500/40 bg-orange-500/10 p-4" data-stage={plan.stage}>
      <div className="text-xs tracking-wide text-orange-300 uppercase">{t.title}</div>
      <div className="mt-2 grid grid-cols-3 gap-2 text-center">
        {plan.stage === "leave" && (
          <>
            <Cell label={t.leave(origin)} value={plan.leave_at} />
            <Cell label={t.park} value={plan.parking} />
            <Cell label={t.gate} value={plan.gate} />
          </>
        )}
        {plan.stage === "enroute" && (
          <>
            <Cell label={t.enroute} value={formatTime(plan.eta)} />
            <Cell label={t.park} value={plan.parking} />
            <Cell label={t.gate} value={plan.gate} />
          </>
        )}
        {plan.stage === "rain" && <p className="col-span-3 text-left text-[15px] text-cyan-200">{t.rain}</p>}
        {plan.stage === "onsite" && (
          <>
            {plan.headliner && <Cell label={`${t.headliner} ${plan.headliner.artist}`} value={plan.headliner.time} />}
            {plan.next && <Cell label={`${t.next} ${plan.next.artist}`} value={plan.next.time} />}
            <Cell label={t.car} value={plan.parking} />
          </>
        )}
        {plan.stage === "exit_wait" && (
          <div className="col-span-3">
            <div className="text-xs text-zinc-400">{t.exitWait}</div>
            <div className="font-mono text-2xl">
              {plan.zone} · {plan.at}
            </div>
          </div>
        )}
        {plan.stage === "exit_go" && (
          <div className="col-span-3">
            <div className="text-xs text-zinc-400">{t.exitGo}</div>
            <div className="font-mono text-2xl text-emerald-300">{plan.zone} →</div>
          </div>
        )}
      </div>
    </div>
  );
}
