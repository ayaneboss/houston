"use client";

import { useMemo, useState } from "react";
import { useHouston } from "@/lib/store";
import { formatTime, scenarioMinutes } from "@/lib/reducer";
import { planFor, type PlanStage } from "@/lib/live";
import { getScenario } from "@/lib/scenarios";
import { useNow } from "@/lib/useNow";
import { LANGS, type Lang } from "@/lib/types";
import { Logo } from "@/components/ui";
import { allArtists, answer, ASK_UI, CHIPS, understand, type Asked } from "@/lib/ask";

type Labels = {
  title: string;
  leave: (origin: string) => string;
  gate: string;
  enroute: string;
  eta: string;
  rain: string;
  headliner: string;
  next: string;
  exitWait: string;
  exitGo: string;
  empty: string;
};

const L: Record<Lang, Labels> = {
  ro: {
    title: "Planul tău",
    leave: (o) => `Pleacă din ${o}`,
    gate: "Poarta",
    enroute: "Pe drum",
    eta: "Sosire",
    rain: "Plouă: adăpostește-te în sala Arena, Berăria sau arcadele Promenadei",
    headliner: "Headliner",
    next: "Urmează",
    exitWait: "Valul tău de plecare",
    exitGo: "Poarta ta pleacă acum",
    empty: "Nicio noutate încă. Distracție plăcută!",
  },
  en: {
    title: "Your plan",
    leave: (o) => `Leave ${o}`,
    gate: "Gate",
    enroute: "On your way",
    eta: "Arrive",
    rain: "Rain: shelter in the Arena hall, Berăria or Promenade arcades",
    headliner: "Headliner",
    next: "Next",
    exitWait: "Your exit wave",
    exitGo: "Your gate is leaving now",
    empty: "No updates yet. Enjoy the show.",
  },
  bg: {
    title: "Твоят план",
    leave: (o) => `Тръгни от ${o}`,
    gate: "Вход",
    enroute: "На път",
    eta: "Пристигане",
    rain: "Дъжд: подслон в зала Arena, Berăria или арките на Променадата",
    headliner: "Хедлайнер",
    next: "Следва",
    exitWait: "Твоята вълна за изход",
    exitGo: "Твоят вход тръгва сега",
    empty: "Все още няма новини. Приятно шоу!",
  },
  hu: {
    title: "A terved",
    leave: (o) => `Indulás: ${o}`,
    gate: "Kapu",
    enroute: "Úton vagy",
    eta: "Érkezés",
    rain: "Eső: menj az Arena csarnokba, a Berăriába vagy a sétány árkádjai alá",
    headliner: "Főfellépő",
    next: "Következik",
    exitWait: "A kijutási hullámod",
    exitGo: "A kapud most indul",
    empty: "Még nincs újdonság. Jó szórakozást!",
  },
  de: {
    title: "Dein Plan",
    leave: (o) => `Abfahrt ${o}`,
    gate: "Tor",
    enroute: "Unterwegs",
    eta: "Ankunft",
    rain: "Regen: Schutz in der Arena-Halle, Berăria oder den Promenaden-Arkaden",
    headliner: "Headliner",
    next: "Danach",
    exitWait: "Deine Ausgangswelle",
    exitGo: "Dein Tor geht jetzt los",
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
  const [draft, setDraft] = useState("");
  const [asked, setAsked] = useState<Asked | null>(null);
  const artists = useMemo(() => allArtists(s), [s]);
  const ui = ASK_UI[lang];

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      {/* Device: navy bezel, light screen with the brand backdrop */}
      <div className="w-[380px] max-w-full rounded-phi-6 bg-ink p-2.5 shadow-[0_3rem_8rem_-3rem_rgb(30_28_20/.6)]">
        <div
          className="relative flex h-[760px] flex-col overflow-hidden rounded-[47px] bg-paper"
          style={{
            background:
              "radial-gradient(22rem 18rem at 0% 0%, rgb(63 136 197 / .30), transparent 70%), radial-gradient(20rem 18rem at 100% 100%, rgb(232 164 79 / .26), transparent 70%), #f8f8f8",
          }}
        >
          <div className="flex items-center justify-between px-7 pt-4 pb-1 font-mono text-xs font-semibold text-ink">
            <span className="tabular-nums">{formatTime(minutes)}</span>
            <span className="h-6 w-24 rounded-full bg-ink" aria-hidden />
            <span>5G ▮</span>
          </div>

          <div className="flex items-center justify-between px-5 pt-3 pb-4">
            <div>
              <div className="font-mono text-[10px] tracking-[0.25em] text-ink-3 uppercase">Live from</div>
              <span className="font-display text-xl font-bold tracking-tight">Beach, Please!</span>
            </div>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              className="glass-inset rounded-full px-3 py-1.5 font-mono text-sm font-medium text-ink outline-none"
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
            {asked && (
              <div className="rise rounded-phi-4 bg-ink p-4 text-paper">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[13px] text-paper/60">
                    {ui.you}: {asked.q}
                  </p>
                  <button onClick={() => setAsked(null)} aria-label="Close" className="-mt-1 text-paper/50 hover:text-paper">
                    ✕
                  </button>
                </div>
                {/* recomputed every render: the answer follows the live plan and the language picker */}
                <p className="mt-2 text-[15px] leading-snug whitespace-pre-line">{answer(asked, s, minutes, lang)}</p>
                <p className="mt-2 font-mono text-[10px] tracking-wide text-paper/40 uppercase">{ui.note}</p>
              </div>
            )}
            {plan && <PlanCard plan={plan} t={L[lang]} origin={origin} />}
            {pushes.length === 0 && <p className="mt-10 text-center text-sm text-ink-3">{L[lang].empty}</p>}
            {[...pushes].reverse().map((b) => (
              <div key={b.card_id} className="glass rise rounded-phi-4 p-4">
                <div className="flex items-center justify-between text-[11px] font-semibold tracking-wide text-ink-3">
                  <span className="inline-flex items-center gap-2">
                    <Logo variant="icon" className="h-3.5" />
                    HOUSTON · LIVE
                  </span>
                  <span className="font-mono">{b.sent_at}</span>
                </div>
                <p className="mt-2 text-[15px] leading-snug text-ink">{b.message[lang]}</p>
              </div>
            ))}
          </div>

          <div className="space-y-2 px-4 pb-6">
            <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
              {CHIPS[lang].map((c) => (
                <button
                  key={c.intent}
                  onClick={() => setAsked({ q: c.label, intent: c.intent })}
                  className="glass-inset shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-medium whitespace-nowrap text-ink"
                >
                  {c.label}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim()) return;
                setAsked(understand(draft.trim(), artists));
                setDraft("");
              }}
              className="glass-inset flex items-center gap-2 rounded-full py-1.5 pr-1.5 pl-4"
            >
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={ui.placeholder}
                maxLength={120}
                aria-label={ui.placeholder}
                className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3"
              />
              <button type="submit" className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-paper">
                {ui.ask}
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs leading-tight text-ink-2">{label}</div>
      <div className="font-display mt-1 text-2xl font-semibold tracking-tight tabular-nums">{value}</div>
    </div>
  );
}

function PlanCard({ plan, t, origin }: { plan: PlanStage; t: Labels; origin: string }) {
  const cells: [string, string][] =
    plan.stage === "leave"
      ? [[t.leave(origin), plan.leave_at], [t.gate, plan.gate], [t.eta, formatTime(plan.eta)]]
      : plan.stage === "enroute"
        ? [[t.enroute, formatTime(plan.eta)], [t.gate, plan.gate]]
        : plan.stage === "onsite"
          ? [
              ...(plan.headliner ? [[`${t.headliner} ${plan.headliner.artist}`, plan.headliner.time] as [string, string]] : []),
              ...(plan.next ? [[`${t.next} ${plan.next.artist}`, plan.next.time] as [string, string]] : []),
              [t.gate, plan.gate] as [string, string],
            ]
          : [];
  return (
    <div
      className="rounded-phi-4 border border-white/40 bg-flare/20 p-4 shadow-[inset_0_1px_0_rgb(255_255_255/.4),0_1.5rem_3rem_-1.5rem_rgb(232_164_79/.6)] backdrop-blur-[28px] backdrop-saturate-[1.35]"
      data-stage={plan.stage}
    >
      <div className="text-[11px] font-semibold tracking-[0.2em] text-[#8a5512] uppercase">{t.title}</div>
      {cells.length > 0 && (
        <div className="mt-3 grid gap-2 text-center" style={{ gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))` }}>
          {cells.map(([label, value]) => (
            <Cell key={label} label={label} value={value} />
          ))}
        </div>
      )}
      {plan.stage === "rain" && <p className="mt-3 rounded-phi-3 bg-signal/12 p-3 text-left text-[15px] leading-snug text-[#1f4f78]">{t.rain}</p>}
      {plan.stage === "exit_wait" && (
        <div className="mt-3 text-center">
          <div className="text-xs text-ink-2">{t.exitWait}</div>
          <div className="font-display mt-1 text-3xl font-semibold tracking-tight">
            {t.gate} {plan.zone} · {plan.at}
          </div>
        </div>
      )}
      {plan.stage === "exit_go" && (
        <div className="mt-3 text-center">
          <div className="text-xs text-ink-2">{t.exitGo}</div>
          <div className="font-display mt-1 text-3xl font-semibold tracking-tight text-ok">
            {t.gate} {plan.zone} →
          </div>
        </div>
      )}
    </div>
  );
}
