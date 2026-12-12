"use client";

import {
  FESTIVAL,
  FORECAST,
  crowdOnSite,
  gateQueueMin,
  dn39Minutes,
  rainAtSite,
  stages,
  stormCell,
  weatherNow,
} from "@/lib/festival";
import { fmtDur, informedMs, useT, useUiLang } from "@/lib/i18n";
import { nowNext } from "@/lib/live";
import { formatTime } from "@/lib/reducer";
import { toMinutes } from "@/lib/scenarios";
import { eventTitle } from "@/lib/scenarios/ro";
import type { EventType, HoustonState, Scenario } from "@/lib/types";
import { SiteRadar } from "./Maps";
import { Panel, SkyIcon, SourceTag } from "./bits";
import { Delivered } from "@/components/ops/Delivered";

// ── Key numbers ─────────────────────────────────────────────────────────────

function Tile({ label, children, foot, tone }: { label: string; children: React.ReactNode; foot?: React.ReactNode; tone?: "warn" | "bad" }) {
  return (
    <div
      className={`glass-inset flex min-w-0 flex-col rounded-phi-4 px-4 py-3 ${
        tone === "bad" ? "ring-1 ring-alert/40" : tone === "warn" ? "ring-1 ring-flare/50" : ""
      }`}
    >
      <span className="font-mono text-[10.5px] font-medium tracking-[0.2em] text-ink-3 uppercase">{label}</span>
      <div className="mt-1 flex items-baseline gap-2">{children}</div>
      {foot && <div className="mt-1 truncate text-xs text-ink-2">{foot}</div>}
    </div>
  );
}

export function KeyNumbers({ s, minutes }: { s: HoustonState; minutes: number }) {
  const crowd = crowdOnSite(s, minutes);
  const queue = gateQueueMin(s, minutes);
  const exiting = minutes > toMinutes("05:30");
  const dn39 = dn39Minutes(s, minutes);
  const told = informedMs(s.broadcasts.at(-1));
  const w = weatherNow(minutes);
  const { now, next } = nowNext(s, minutes);
  const cell = stormCell(minutes);
  const t = useT();
  const n = (x: number) => x.toLocaleString(t.locale);
  return (
    <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      <Tile
        label={t.onSite}
        tone={exiting ? (queue >= 30 ? "bad" : queue >= 10 ? "warn" : undefined) : undefined}
        foot={exiting ? t.gateQueue(queue) : t.ofTickets(n(FESTIVAL.tickets))}
      >
        <span className="font-display text-3xl font-semibold tabular-nums">{n(Math.round(crowd * 1000))}</span>
      </Tile>
      <Tile label={t.dn39} tone={dn39 >= 65 ? "bad" : dn39 >= 48 ? "warn" : undefined} foot={t.normal35}>
        <span className="font-display text-3xl font-semibold tabular-nums">{dn39}</span>
        <span className="text-sm text-ink-2">min</span>
      </Tile>
      <Tile label={t.tti} foot={told == null ? t.ttiNone : t.ttiBase}>
        <span className={`font-display text-3xl font-semibold tabular-nums ${told == null ? "text-ink-3" : "text-[#1f6e4a]"}`}>
          {told == null ? "—" : fmtDur(told)}
        </span>
      </Tile>
      <Tile
        label={t.weatherAtSite}
        tone={w.rainRate > 0 ? "bad" : cell?.approaching ? "warn" : undefined}
        foot={
          w.rainRate > 0
            ? t.raining(w.rainRate)
            : cell?.approaching
              ? t.stormKm(Math.round(cell.distance))
              : t.windRain(w.wind, w.rain)
        }
      >
        <SkyIcon sky={w.sky} className="h-8 w-8 self-center" />
        <span className="font-display text-3xl font-semibold tabular-nums">{w.temp}°</span>
      </Tile>
      <Tile label="Main Stage" foot={next ? t.next(next.artist, next.time) : t.lastSet}>
        <span className="truncate font-display text-2xl font-semibold tracking-tight">{now ? now.artist : next ? t.notStarted : t.closed}</span>
      </Tile>
    </section>
  );
}

// ── Weather ─────────────────────────────────────────────────────────────────

export function Weather({ minutes }: { minutes: number }) {
  const cell = stormCell(minutes);
  const rain = rainAtSite(minutes);
  const t = useT();
  let line: React.ReactNode;
  let tone = "text-ink-2";
  if (rain > 0) {
    line = t.rainNow(rain);
    tone = "text-[#a82e22]";
  } else if (cell?.approaching) {
    line = t.stormComing(Math.round(cell.distance), Math.round(cell.etaMin));
    tone = cell.etaMin <= 25 ? "text-[#a82e22]" : "text-[#8a5512]";
  } else if (cell) {
    line = t.stormPassed;
    tone = "text-[#1f6e4a]";
  } else {
    line = t.noRain;
  }
  return (
    <Panel title={t.weather} right={<span className="font-mono text-xs text-ink-3">Costinești · radar 40 km</span>}>
      <SiteRadar minutes={minutes} />
      <p className={`mt-3 text-sm font-medium ${tone}`}>{line}</p>

      <div className="mt-4 grid grid-cols-5 gap-1.5 sm:grid-cols-10">
        {FORECAST.map((h, i) => {
          const start = toMinutes(h.t);
          const end = i + 1 < FORECAST.length ? toMinutes(FORECAST[i + 1].t) : start + 60;
          const current = minutes >= start && minutes < end;
          return (
            <div
              key={h.t}
              className={`flex flex-col items-center rounded-phi-3 px-1 py-2 text-center ${current ? "bg-ink text-paper" : "bg-white/35"}`}
            >
              <span className={`font-mono text-[10.5px] ${current ? "text-paper/70" : "text-ink-3"}`}>{h.t}</span>
              <SkyIcon sky={h.sky} className="my-1 h-6 w-6" />
              <span className="text-sm font-semibold tabular-nums">{h.temp}°</span>
              <span className={`font-mono text-[10.5px] ${h.rain >= 50 ? "font-semibold text-[#3f88c5]" : current ? "text-paper/60" : "text-ink-3"}`}>
                {h.rain}%
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-ink-3">{t.forecastNote}</p>
    </Panel>
  );
}

// ── Timetable ───────────────────────────────────────────────────────────────

export function Timetable({ s, minutes, scenario }: { s: HoustonState; minutes: number; scenario: Scenario }) {
  const from = toMinutes("16:00");
  const to = toMinutes("06:00");
  const pct = (m: number) => `${((Math.min(to, Math.max(from, m)) - from) / (to - from)) * 100}%`;
  const hours = Array.from({ length: 8 }, (_, i) => from + i * 120);
  const t = useT();
  return (
    <Panel title={t.timetable} right={<span className="font-mono text-xs text-ink-3">{t.stages3}</span>}>
      <div className="relative">
        <div className="ml-28 flex justify-between font-mono text-[10.5px] text-ink-3">
          {hours.map((m) => (
            <span key={m}>{formatTime(m)}</span>
          ))}
        </div>
        <div className="mt-2 space-y-2">
          {stages(s, scenario.lineup).map((st) => (
            <div key={st.name} className="flex items-center gap-3">
              <span className="w-25 shrink-0 text-sm font-semibold text-ink-2">{st.name}</span>
              <div className="relative h-11 flex-1 rounded-phi-3 bg-ink/[.04]">
                {st.slots.map((sl) => {
                  const live = minutes >= sl.start && minutes < sl.end;
                  const done = minutes >= sl.end;
                  return (
                    <div
                      key={sl.artist}
                      title={`${sl.artist} · ${sl.time}`}
                      className={`absolute inset-y-0.5 flex flex-col justify-center overflow-hidden rounded-phi-2 px-2 leading-tight ${
                        live
                          ? "bg-ink text-paper"
                          : sl.moved
                            ? "bg-flare/25 text-ink ring-1 ring-flare/60"
                            : done
                              ? "bg-white/30 text-ink-3"
                              : "bg-white/70 text-ink"
                      }`}
                      style={{ left: pct(sl.start), width: `calc(${pct(sl.end)} - ${pct(sl.start)} - 3px)` }}
                    >
                      <span className="truncate text-[12px] font-semibold">{sl.artist}</span>
                      <span className={`truncate font-mono text-[10px] ${live ? "text-paper/70" : "text-ink-3"}`}>
                        {sl.time}
                        {sl.moved ? ` · ${t.moved}` : ""}
                      </span>
                    </div>
                  );
                })}
                {minutes >= from && minutes <= to && (
                  <div className="pointer-events-none absolute -inset-y-1 w-0.5 rounded-full bg-flare" style={{ left: pct(minutes) }} />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

// ── Feed and sent log ──────────────────────────────────────────────────────

const TYPE_DOT: Record<EventType, string> = {
  flight: "bg-signal",
  weather: "bg-[#2a9bb0]",
  traffic: "bg-flare",
  crowd: "bg-[#8a5cc2]",
  schedule: "bg-ok",
};

export function Feed({ s }: { s: HoustonState }) {
  const t = useT();
  const lang = useUiLang();
  return (
    <Panel title={t.feed} right={<span className="font-mono text-xs text-ink-3">{t.feedSources}</span>}>
      {s.events.length === 0 && <p className="text-sm text-ink-3">{t.feedQuiet}</p>}
      <ul className="max-h-80 divide-y divide-ink/[.07] overflow-y-auto">
        {/* skipped = a scripted event whose condition failed (no swap → no "NOVA on stage") */}
        {[...s.events].filter((e) => !e.skipped).reverse().map((e) => (
          <li key={e.id} className="rise flex gap-3 py-2.5 text-sm leading-snug first:pt-0">
            <span className="w-11 shrink-0 font-mono text-xs text-ink-3">{e.t}</span>
            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${TYPE_DOT[e.type]}`} />
            <span className="text-ink">{eventTitle(e, lang)}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function SentLog({ s }: { s: HoustonState }) {
  const t = useT();
  const lang = useUiLang();
  return (
    <Panel title={t.sentPublic} right={<SourceTag>{t.sentChannels}</SourceTag>}>
      {s.broadcasts.length === 0 && <p className="text-sm text-ink-3">{t.nothingSent}</p>}
      <ul className="max-h-80 space-y-2 overflow-y-auto">
        {[...s.broadcasts].reverse().map((b) => (
          <li key={b.card_id} className="rise rounded-phi-3 bg-white/40 px-3 py-2.5 text-sm">
            <div className="mb-0.5 flex items-center gap-2 font-mono text-xs text-ink-3">
              <span>{b.sent_at}</span>
              <span>→ {b.channels.map((c) => t.channel[c]).join(" · ")}</span>
              {b.sent_by && <span>{t.byWho(b.sent_by)}</span>}
              <span className="ml-auto">{b.withdrawn_ms ? <span className="font-semibold text-[#a82e22] uppercase">{t.withdrawn}</span> : t.langs5}</span>
            </div>
            <p className={b.withdrawn_ms ? "text-ink-3 line-through" : "text-ink"}>{b.message[lang]}</p>
            {informedMs(b) != null && <p className="mt-1 font-mono text-[11px] text-[#1f6e4a]">{t.toldIn(fmtDur(informedMs(b)!))}</p>}
            {!b.withdrawn_ms && <Delivered cardId={b.card_id} className="mt-0.5 font-mono text-[11px]" />}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
