"use client";

import Link from "next/link";
import { useEffect } from "react";
import { roomHref, setOperator, useHouston, useOperator, useSyncStatus } from "@/lib/store";
import { formatTime, scenarioMinutes } from "@/lib/reducer";
import { useScenarioDriver } from "@/lib/player";
import { getScenario } from "@/lib/scenarios";
import { useNow } from "@/lib/useNow";
import { FESTIVAL } from "@/lib/festival";
import { informedMs, setUiLang, useT, useUiLang, type UiLang } from "@/lib/i18n";
import { Badge, Eyebrow, Logo } from "@/components/ui";
import { DecisionCard } from "@/components/ops/DecisionCard";
import { Arrivals } from "@/components/ops/Arrivals";
import { Feed, KeyNumbers, SentLog, Timetable, Weather } from "@/components/ops/Panels";
import { Panel } from "@/components/ops/bits";
import { NewAnnouncementButton } from "@/components/ops/NewAnnouncement";
import { LiveWatch } from "@/components/ops/LiveWatch";
import { CrowdHeat } from "@/components/ops/CrowdHeat";
import { SimDock } from "@/components/ops/SimDock";
import { PhoneQrButton, StartHere } from "@/components/ops/StartHere";
import { ScreensOnline } from "@/components/ops/Delivered";
import { NightReport } from "@/components/ops/NightReport";
import { toMinutes } from "@/lib/scenarios";
import { StageScreens } from "@/components/venue/StageScreens";

const RANK = { high: 0, medium: 1, low: 2 } as const;

// The festival-day console: what ops sees on the day. The simulation that drives it lives
// in the separate dock (bottom right).
export default function Ops() {
  useScenarioDriver();
  const s = useHouston();
  const sync = useSyncStatus();
  const now = useNow();
  const scenario = getScenario(s.scenario);
  const minutes = scenarioMinutes(s.clock, now || s.clock.anchorMs);
  const time = formatTime(minutes);

  // Open cards first, the most severe on top (then newest); decided cards below, newest first.
  const cards = [...s.cards].sort(
    (a, b) =>
      Number(a.status !== "pending") - Number(b.status !== "pending") ||
      (a.status === "pending" ? RANK[a.severity] - RANK[b.severity] : 0) ||
      s.cards.indexOf(b) - s.cards.indexOf(a),
  );
  const pending = s.cards.filter((c) => c.status === "pending").length;
  const live = sync.transport !== "supabase" || sync.connected;
  const t = useT();
  const lang = useUiLang();
  const operator = useOperator();

  // /ops?lang=ro opens the dashboard in Romanian (and remembers it on this device)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("lang");
    if (q === "ro" || q === "en") setUiLang(q);
  }, []);

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 p-4 pb-20 sm:p-6 sm:pb-20">
      <header className="glass relative z-30 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 rounded-phi-5 px-6 py-4">
        <div className="flex items-center gap-4">
          <Link href="/" aria-label="Houston home">
            <Logo variant="icon" className="h-9" />
          </Link>
          <div>
            <Eyebrow>{t.missionControl}</Eyebrow>
            <h1 className="font-display text-lg font-semibold tracking-tight">
              {FESTIVAL.name} · {t.day} · {FESTIVAL.place}
            </h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
              <span title={t.roomHint}>
                {t.room} <span className="font-mono font-semibold text-ink-2">{sync.room}</span>
              </span>
              <span aria-hidden>·</span>
              <button
                onClick={() => {
                  const name = window.prompt(t.renameOperator, operator);
                  if (name) setOperator(name);
                }}
                className="hover:text-ink"
              >
                {t.operator} <span className="font-semibold text-ink-2">{operator}</span> ✎
              </button>
              <span aria-hidden>·</span>
              <span>{t.screens}:</span>
              {(
                [
                  ["/wall", t.screenWall],
                  ["/phone", t.screenPhone],
                  ["/venue", t.screenVenue],
                ] as const
              ).map(([path, label]) => (
                <a key={path} href={roomHref(path, sync.room)} target="_blank" rel="noreferrer" className="font-medium text-signal hover:underline">
                  {label}
                </a>
              ))}
              <PhoneQrButton />
              <ScreensOnline />
              <span aria-hidden>·</span>
              <a href={roomHref("/security", sync.room)} target="_blank" rel="noreferrer" className="font-semibold text-[#a82e22] hover:underline">
                {t.securityLink}
              </a>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex gap-0.5 rounded-full bg-ink/[.05] p-0.5" role="group" aria-label="Dashboard language">
            {(["en", "ro"] as UiLang[]).map((l) => (
              <button
                key={l}
                onClick={() => setUiLang(l)}
                className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold uppercase transition ${lang === l ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"}`}
              >
                {l}
              </button>
            ))}
          </div>
          {pending > 0 ? (
            <Badge tone="flare" pulse>
              {t.waiting(pending)}
            </Badge>
          ) : (
            <Badge tone="ok">{t.allClear}</Badge>
          )}
          <div className="text-right">
            <span className="block font-display text-5xl leading-none font-semibold tracking-tight tabular-nums" aria-label="Scenario clock">
              {time}
            </span>
            <span className="font-mono text-[11px] tracking-wider text-ink-3 uppercase">{t.date(minutes >= 1440)}</span>
          </div>
        </div>
      </header>

      <KeyNumbers s={s} minutes={minutes} />

      <div className="grid items-start gap-4 xl:grid-cols-12">
        <div className="flex flex-col gap-4 xl:col-span-5">
          <Panel
            title={t.needsDecision}
            right={
              <span className="flex items-center gap-2">
                {pending > 0 ? <Badge tone="flare">{t.open(pending)}</Badge> : <span className="font-mono text-xs text-ink-3">{t.today(cards.length)}</span>}
                <NewAnnouncementButton time={time} />
              </span>
            }
          >
            <LiveWatch />
            {cards.length === 0 && <StartHere s={s} scenario={scenario} minutes={minutes} />}
            {!s.clock.running && cards.length > 0 && minutes >= toMinutes(scenario.end) - 1 && (
              <a href="#report" className="glass-inset mb-4 flex items-center justify-between gap-3 rounded-phi-3 px-4 py-3 text-sm font-medium text-ink hover:bg-white/60">
                {t.nightOver}
                <span className="text-signal">↓</span>
              </a>
            )}
            <div className="space-y-4">
              {cards.map((c) => (
                <DecisionCard
                  key={c.id}
                  card={c}
                  time={time}
                  minute={Math.floor(minutes)}
                  sentAt={s.broadcasts.find((b) => b.card_id === c.id)?.sent_at}
                  told={informedMs(s.broadcasts.find((b) => b.card_id === c.id))}
                  clockWaits={s.clock.pausedFor === c.id}
                />
              ))}
            </div>
          </Panel>
          <Weather minutes={minutes} />
          <Feed s={s} />
          <div id="report" className="scroll-mt-4">
            <Panel
              title={t.report.title}
              right={
                <a href={roomHref("/report", sync.room)} target="_blank" rel="noreferrer" className="text-xs font-medium text-signal hover:underline">
                  {t.report.link}
                </a>
              }
            >
              <NightReport s={s} />
            </Panel>
          </div>
        </div>

        <div className="flex flex-col gap-4 xl:col-span-7">
          <StageScreens s={s} minutes={minutes} time={time} />
          <CrowdHeat s={s} minutes={minutes} />
          <Arrivals minutes={minutes} />
          <Timetable s={s} minutes={minutes} scenario={scenario} />
          <SentLog s={s} />
        </div>
      </div>

      <footer className="flex flex-wrap justify-between gap-2 px-2 font-mono text-xs text-ink-3">
        <span className="inline-flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${live && !sync.error ? "bg-ok" : "pulse bg-flare"}`} />
          {sync.transport === "supabase" ? t.syncLive(sync.connected) : t.syncLocal}
          {sync.error ? (
            <span className="font-semibold text-[#8a5512]">· {t.saveError(sync.error)}</span>
          ) : sync.pending > 0 ? (
            <span>· {t.saving(sync.pending)}</span>
          ) : null}
        </span>
        <span>{t.sources}</span>
      </footer>

      <SimDock s={s} scenario={scenario} />
    </main>
  );
}
