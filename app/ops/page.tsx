"use client";

import Link from "next/link";
import { useHouston, useSyncStatus } from "@/lib/store";
import { formatTime, scenarioMinutes } from "@/lib/reducer";
import { useScenarioDriver } from "@/lib/player";
import { getScenario } from "@/lib/scenarios";
import { useNow } from "@/lib/useNow";
import { FESTIVAL, dateLabel } from "@/lib/festival";
import { Badge, Eyebrow, Logo } from "@/components/ui";
import { DecisionCard } from "@/components/ops/DecisionCard";
import { Arrivals } from "@/components/ops/Arrivals";
import { Feed, KeyNumbers, SentLog, Timetable, Weather } from "@/components/ops/Panels";
import { Panel } from "@/components/ops/bits";
import { SimDock } from "@/components/ops/SimDock";
import { StageScreens } from "@/components/venue/StageScreens";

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

  const cards = [...s.cards].sort(
    (a, b) => Number(a.status === "approved") - Number(b.status === "approved") || s.cards.indexOf(b) - s.cards.indexOf(a),
  );
  const pending = s.cards.filter((c) => c.status === "pending").length;
  const live = sync.transport !== "supabase" || sync.connected;

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 p-4 pb-20 sm:p-6 sm:pb-20">
      <header className="glass flex flex-wrap items-center justify-between gap-x-8 gap-y-3 rounded-phi-5 px-6 py-4">
        <div className="flex items-center gap-4">
          <Link href="/" aria-label="Houston home">
            <Logo variant="icon" className="h-9" />
          </Link>
          <div>
            <Eyebrow>Houston · Mission control</Eyebrow>
            <h1 className="font-display text-lg font-semibold tracking-tight">
              {FESTIVAL.name} · {FESTIVAL.day} · {FESTIVAL.place}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-6">
          {pending > 0 ? (
            <Badge tone="flare" pulse>
              {pending} decision{pending === 1 ? "" : "s"} waiting
            </Badge>
          ) : (
            <Badge tone="ok">all clear</Badge>
          )}
          <div className="text-right">
            <span className="block font-display text-5xl leading-none font-semibold tracking-tight tabular-nums" aria-label="Scenario clock">
              {time}
            </span>
            <span className="font-mono text-[11px] tracking-wider text-ink-3 uppercase">{dateLabel(minutes)}</span>
          </div>
        </div>
      </header>

      <KeyNumbers s={s} minutes={minutes} scenario={scenario} />

      <div className="grid items-start gap-4 xl:grid-cols-12">
        <div className="flex flex-col gap-4 xl:col-span-5">
          <Panel
            title="Needs a decision"
            right={pending > 0 ? <Badge tone="flare">{pending} open</Badge> : <span className="font-mono text-xs text-ink-3">{cards.length} today</span>}
          >
            {cards.length === 0 && (
              <p className="text-sm text-ink-3">Nothing needs a decision. Houston drafts a card here the moment something changes.</p>
            )}
            <div className="space-y-4">
              {cards.map((c) => (
                <DecisionCard
                  key={c.id}
                  card={c}
                  time={time}
                  minute={Math.floor(minutes)}
                  sentAt={s.broadcasts.find((b) => b.card_id === c.id)?.sent_at}
                />
              ))}
            </div>
          </Panel>
          <Weather minutes={minutes} />
          <Feed s={s} />
        </div>

        <div className="flex flex-col gap-4 xl:col-span-7">
          <StageScreens s={s} minutes={minutes} time={time} />
          <Arrivals minutes={minutes} />
          <Timetable s={s} minutes={minutes} scenario={scenario} />
          <SentLog s={s} />
        </div>
      </div>

      <footer className="flex flex-wrap justify-between gap-2 px-2 font-mono text-xs text-ink-3">
        <span className="inline-flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${live ? "bg-ok" : "pulse bg-flare"}`} />
          {sync.transport === "supabase"
            ? `${sync.connected ? "LIVE" : "connecting"} · synced with wall and phones`
            : "synced with wall and phones on this device"}
        </span>
        <span>Weather: Open-Meteo · Aircraft: adsb.lol (ODbL) · Maps: Natural Earth</span>
      </footer>

      <SimDock s={s} scenario={scenario} />
    </main>
  );
}
