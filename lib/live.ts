import { artistLate } from "./arrivals";
import { getScenario, toMinutes } from "./scenarios";
import type { Broadcast, HoustonState, LineupSlot } from "./types";

/** How long the wall shows a message when the card doesn't say. */
export const DEFAULT_WALL_TTL_MIN = 20;

export type Slot = LineupSlot & { start: number; end: number; /** the artist won't be on stage on time */ late?: boolean };

/** Tonight's lineup with every approved change applied (e.g. the NOVA / ECHO 9 swap). */
export function effectiveLineup(s: HoustonState): Slot[] {
  const scenario = getScenario(s.scenario);
  const overrides = new Map<string, string>();
  for (const c of s.cards)
    if (c.status === "approved") for (const ch of c.lineup_changes ?? []) overrides.set(ch.artist, ch.time);
  const slots = scenario.lineup
    .map((l) => ({ ...l, time: overrides.get(l.artist) ?? l.time }))
    .map((l) => ({ ...l, start: toMinutes(l.time) }))
    .sort((a, b) => a.start - b.start);
  return slots.map((l, i) => ({
    ...l,
    end: i + 1 < slots.length ? slots[i + 1].start : l.ends ? toMinutes(l.ends) : l.start + 90,
  }));
}

/** Now and next on the Main Stage, each flagged when its artist won't be there on time. */
export function nowNext(s: HoustonState, minutes: number) {
  const slots = effectiveLineup(s);
  const flag = (l: Slot | undefined) => (l ? { ...l, late: artistLate(l.artist, l.start, minutes) } : null);
  return {
    now: flag(slots.find((l) => l.start <= minutes && minutes < l.end)),
    next: flag(slots.find((l) => l.start > minutes)),
  };
}

export type WallContent =
  | { kind: "message"; broadcast: Broadcast }
  | { kind: "nownext"; now: Slot | null; next: Slot | null }
  | { kind: "idle" };

const RANK = { high: 3, medium: 2, low: 1 } as const;

/** Wall messages still on screen at this minute, most important first (then newest first). */
export function activeWall(s: HoustonState, minutes: number): Broadcast[] {
  const ended = new Set(s.broadcasts.filter((b) => !b.withdrawn_ms).flatMap((b) => b.supersedes ?? []));
  return s.broadcasts
    .map((b, i) => ({ b, i }))
    .filter(
      ({ b }) =>
        b.channels.includes("wall") &&
        !b.withdrawn_ms &&
        !ended.has(b.card_id) &&
        minutes - b.sent_min < (b.wall_ttl_min ?? DEFAULT_WALL_TTL_MIN),
    )
    .sort((x, y) => RANK[y.b.severity ?? "medium"] - RANK[x.b.severity ?? "medium"] || y.i - x.i)
    .map(({ b }) => b);
}

/**
 * What the LED wall shows: the most important message still on screen, else Now / Next,
 * else the logo. A newer "on stage" line can't push a storm warning off the wall; an
 * all-clear ends it (supersedes).
 */
export function wallContent(s: HoustonState, minutes: number): WallContent {
  const top = activeWall(s, minutes)[0];
  if (top) return { kind: "message", broadcast: top };
  const { now, next } = nowNext(s, minutes);
  if (now || next) return { kind: "nownext", now, next };
  return { kind: "idle" };
}

export type PlanStage =
  | { stage: "leave"; leave_at: string; gate: string; eta: number }
  | { stage: "enroute"; gate: string; eta: number }
  | { stage: "rain" }
  | { stage: "onsite"; headliner: Slot | null; next: Slot | null; gate: string }
  | { stage: "exit_wait"; zone: string; at: string }
  | { stage: "exit_go"; zone: string };

const approved = (s: HoustonState, id: string) => s.cards.some((c) => c.id === id && c.status === "approved");

/** The visitor's personal plan, moving through the night. Null until arrivals advice is sent. */
export function planFor(s: HoustonState, minutes: number): PlanStage | null {
  const scenario = getScenario(s.scenario);
  const v = scenario.visitor;
  if (approved(s, "c5")) {
    const wave = scenario.exit_waves.find((w) => w.zone === v.gate);
    if (wave && minutes < toMinutes(wave.at)) return { stage: "exit_wait", zone: wave.zone, at: wave.at };
    return { stage: "exit_go", zone: v.gate };
  }
  if (!approved(s, "c1")) return null;
  const leave = toMinutes(v.leave_at);
  const arrive = leave + v.travel_min;
  if (minutes < leave) return { stage: "leave", leave_at: v.leave_at, gate: v.gate, eta: arrive };
  if (minutes < arrive) return { stage: "enroute", gate: v.gate, eta: arrive };
  const rain = s.broadcasts.find((b) => b.card_id === "c3" && !b.withdrawn_ms);
  if (rain && !approved(s, "c3b") && minutes - rain.sent_min < 60) return { stage: "rain" };
  const headliner = effectiveLineup(s).find((l) => l.headliner) ?? null;
  const { next } = nowNext(s, minutes);
  // Don't show the headliner twice when they are also the next act.
  const nextOther = next && next.artist !== headliner?.artist ? next : null;
  return { stage: "onsite", headliner, next: nextOther, gate: v.gate };
}
