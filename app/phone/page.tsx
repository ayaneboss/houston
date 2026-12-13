"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useHouston } from "@/lib/store";
import { useReachReport } from "@/lib/reach";
import { formatTime, scenarioMinutes } from "@/lib/reducer";
import { planFor, type PlanStage } from "@/lib/live";
import { getScenario } from "@/lib/scenarios";
import { useNow } from "@/lib/useNow";
import { LANGS, type Lang } from "@/lib/types";
import { Logo } from "@/components/ui";
import { allArtists, answer, ASK_UI, CHIPS, understand, type Asked } from "@/lib/ask";
import { isCritical } from "@/lib/graphics/compose";
import type { Broadcast, HoustonState } from "@/lib/types";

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
  withdrawn: string;
  important: string;
  safety: string;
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
    withdrawn: "Retras de organizatori",
    important: "Important",
    safety: "Alertă de siguranță",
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
    withdrawn: "Withdrawn by the organisers",
    important: "Important",
    safety: "Safety alert",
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
    withdrawn: "Оттеглено от организаторите",
    important: "Важно",
    safety: "Сигнал за безопасност",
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
    withdrawn: "A szervezők visszavonták",
    important: "Fontos",
    safety: "Biztonsági riasztás",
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
    withdrawn: "Von den Veranstaltern zurückgezogen",
    important: "Wichtig",
    safety: "Sicherheitswarnung",
  },
};

// The visitor's language: their pick, remembered on the phone; at first, the phone's own language.
const LANG_KEY = "houston.phone.lang";
const LANG_EVENT = "houston-phone-lang";
const isLang = (v: string | null): v is Lang => !!v && (LANGS as readonly string[]).includes(v);
function readLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (isLang(saved)) return saved;
  } catch {}
  const own = navigator.language.slice(0, 2).toLowerCase();
  return isLang(own) ? own : "en";
}
function subscribeLang(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(LANG_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(LANG_EVENT, cb);
  };
}
function setPhoneLang(l: Lang) {
  try {
    localStorage.setItem(LANG_KEY, l);
  } catch {}
  window.dispatchEvent(new Event(LANG_EVENT));
}

export default function Phone() {
  const s = useHouston();
  useReachReport("phone", s.broadcasts);
  const now = useNow(500);
  const lang = useSyncExternalStore(subscribeLang, readLang, () => "en" as Lang);
  const minutes = scenarioMinutes(s.clock, now || s.clock.anchorMs);
  const plan = planFor(s, minutes);
  const origin = getScenario(s.scenario).visitor.origin;
  const pushes = s.broadcasts.filter((b) => b.channels.includes("push"));
  // newest first, with any safety alert still in force pinned on top
  const shown = [...pushes].reverse().sort((a, b) => Number(level(s, b) === "safety" && !b.withdrawn_ms) - Number(level(s, a) === "safety" && !a.withdrawn_ms));
  useBuzz(s, pushes);
  const [draft, setDraft] = useState("");
  const [asked, setAsked] = useState<Asked | null>(null);
  const artists = useMemo(() => allArtists(s), [s]);
  const ui = ASK_UI[lang];

  return (
    <main className="flex flex-1 items-center justify-center sm:p-4">
      {/* On a real phone the page is the app, full screen. On a laptop it sits in a drawn device
          (navy bezel) so the room can see it next to the dashboard. */}
      <div className="w-full sm:w-[380px] sm:max-w-full sm:rounded-phi-6 sm:bg-ink sm:p-2.5 sm:shadow-[0_3rem_8rem_-3rem_rgb(30_28_20/.6)]">
        <div
          className="relative flex h-[100dvh] flex-col overflow-hidden bg-paper sm:h-[760px] sm:rounded-[47px]"
          style={{
            background:
              "radial-gradient(22rem 18rem at 0% 0%, rgb(63 136 197 / .30), transparent 70%), radial-gradient(20rem 18rem at 100% 100%, rgb(232 164 79 / .26), transparent 70%), #f8f8f8",
          }}
        >
          <div className="hidden items-center justify-between px-7 pt-4 pb-1 font-mono text-xs font-semibold text-ink sm:flex">
            <span className="tabular-nums">{formatTime(minutes)}</span>
            <span className="h-6 w-24 rounded-full bg-ink" aria-hidden />
            <span>5G ▮</span>
          </div>

          <div className="flex items-center justify-between px-5 pt-[max(.75rem,env(safe-area-inset-top))] pb-4 sm:pt-3">
            <div>
              <div className="font-mono text-[10px] tracking-[0.25em] text-ink-3 uppercase">
                Live from
                {/* festival time; on a laptop the drawn status bar shows it */}
                <span className="ml-2 tracking-normal text-ink-2 tabular-nums sm:hidden">{formatTime(minutes)}</span>
              </div>
              <span className="font-display text-xl font-bold tracking-tight">Beach, Please!</span>
            </div>
            <select
              value={lang}
              onChange={(e) => setPhoneLang(e.target.value as Lang)}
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
            {shown.map((b) => {
              const lv = b.withdrawn_ms ? "normal" : level(s, b);
              const safety = lv === "safety";
              return (
                <div
                  key={b.card_id}
                  className={`rise rounded-phi-4 p-4 ${
                    safety
                      ? "bg-gradient-to-br from-[#ff453a] to-[#c4170f] text-white shadow-[0_1.5rem_3rem_-1.5rem_rgb(196_23_15/.8)]"
                      : lv === "important"
                        ? "glass relative overflow-hidden pl-5"
                        : "glass"
                  } ${b.withdrawn_ms ? "opacity-60" : ""}`}
                  role={safety ? "alert" : undefined}
                >
                  {lv === "important" && <span className="absolute inset-y-0 left-0 w-1.5 bg-alert" aria-hidden />}
                  <div className={`flex items-center justify-between text-[11px] font-semibold tracking-wide ${safety ? "text-white/80" : "text-ink-3"}`}>
                    <span className="inline-flex items-center gap-2">
                      <Logo variant="icon" className={`h-3.5 ${safety ? "brightness-0 invert" : ""}`} />
                      HOUSTON · LIVE
                    </span>
                    <span className="font-mono">{b.sent_at}</span>
                  </div>
                  {b.withdrawn_ms && <p className="mt-2 text-[12px] font-semibold tracking-wide text-alert uppercase">{L[lang].withdrawn}</p>}
                  {lv !== "normal" && (
                    <p className={`mt-2 text-[12px] font-bold tracking-[0.12em] uppercase ${safety ? "text-white" : "text-alert"}`}>
                      {safety ? `⚠ ${L[lang].safety}` : L[lang].important}
                    </p>
                  )}
                  <p
                    className={`mt-1.5 leading-snug ${safety ? "text-[17px] font-semibold text-white" : "text-[15px] text-ink"} ${b.withdrawn_ms ? "line-through decoration-ink/40" : ""}`}
                  >
                    {b.message[lang]}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="space-y-2 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-6">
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
                className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-3 sm:text-sm"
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

/** How loudly a message speaks on the phone: a safety alert (evacuation, lightning, stop show), important (high severity), or normal. */
function level(s: HoustonState, b: Broadcast): "safety" | "important" | "normal" {
  const card = s.cards.find((c) => c.id === b.card_id);
  if (card?.safety || isCritical(card?.source)) return "safety";
  return b.severity === "high" ? "important" : "normal";
}

/** Vibrate when an urgent message arrives while the page is open (Android; iPhones ignore it). */
function useBuzz(s: HoustonState, pushes: Broadcast[]) {
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    const ids = pushes.filter((b) => !b.withdrawn_ms).map((b) => b.card_id);
    if (!seen.current) {
      seen.current = new Set(ids);
      return;
    }
    const fresh = pushes.filter((b) => !b.withdrawn_ms && !seen.current!.has(b.card_id));
    fresh.forEach((b) => seen.current!.add(b.card_id));
    const lv = fresh.map((b) => level(s, b));
    if (lv.includes("safety")) navigator.vibrate?.([300, 120, 300, 120, 300]);
    else if (lv.includes("important")) navigator.vibrate?.([200, 100, 200]);
  }, [s, pushes]);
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
