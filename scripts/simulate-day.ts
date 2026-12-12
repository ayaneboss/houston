/**
 * Headless full-day simulation: runs the real reducer, player, wall and visitor-plan logic
 * minute by minute from 14:00 to the end of the night with a scripted ops operator, and logs
 * what every screen shows. Runs the night three times: demo mode (skip quiet time), full length,
 * and a night where ops says no to the NOVA swap ("Wait and see"), to check the script and the
 * screens follow the decision. Then checks wall priority, late approvals and time to approval.
 *
 *   bun scripts/simulate-day.ts [startHH:MM]
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { formatTime, initialState, reduce, scenarioMinutes } from "../lib/reducer";
import { nextStep } from "../lib/player-core";
import { activeWall, planFor, wallContent, type PlanStage, type WallContent } from "../lib/live";
import { crowdOnSite, gateQueueMin } from "../lib/festival";
import { LEGS } from "../lib/arrivals";
import { getScenario, toMinutes } from "../lib/scenarios";
import { LANGS, type Action, type HoustonState } from "../lib/types";

const START = process.argv[2] ?? "14:00";
const SPEED = 60 as const;
const OPERATOR_READ_SEC = 4; // real seconds ops needs to read a card and click
const PRESENTER_TALK_SEC = 15; // real seconds the presenter talks while the clock is auto-paused
const TICK_MS = 200; // same cadence as the browser driver

const scenario = getScenario(initialState().scenario);

function describeWall(w: WallContent): string {
  if (w.kind === "message") return `MESSAGE "${(w.broadcast.wall ?? w.broadcast.message).en}"`;
  if (w.kind === "nownext")
    return `NOW ${w.now ? `${w.now.artist}${w.now.late ? " (DELAYED)" : ""}` : "—"} · NEXT ${w.next ? `${w.next.artist} ${w.next.late ? "DELAYED" : w.next.time}` : "—"}`;
  return "logo";
}

function describePlan(p: PlanStage | null): string {
  if (!p) return "(none)";
  switch (p.stage) {
    case "leave":
      return `leave ${p.leave_at} · gate ${p.gate} · arrive ${formatTime(p.eta)}`;
    case "enroute":
      return `on your way · arrive ${formatTime(p.eta)} · gate ${p.gate}`;
    case "rain":
      return "rain: shelter in Arena hall / Berăria / arcades";
    case "onsite":
      return `headliner ${p.headliner?.artist} ${p.headliner?.time} · next ${p.next ? `${p.next.artist} ${p.next.time}` : "—"} · gate ${p.gate}`;
    case "exit_wait":
      return `exit wave gate ${p.zone} ${p.at}`;
    case "exit_go":
      return `gate ${p.zone} leaving now`;
  }
}

type Run = { lines: string[]; realSec: number; exitSentMs: number; s: HoustonState; issues: string[]; wallLog: [number, string][] };

/**
 * What the scripted operator does: approve each card, or close named ones with one of their
 * options ("*" closes every card), and how many real seconds they take to read a card.
 */
type Policy = Record<string, { hold: string }>;
type Operator = { policy?: Policy; readSec?: number };

function run(skipQuiet: boolean, { policy = {}, readSec = OPERATOR_READ_SEC }: Operator = {}): Run {
  let realMs = 0;
  let s = initialState();
  const act = (a: Action) => (s = reduce(s, a));
  act({ type: "skipquiet/set", on: skipQuiet });
  act({ type: "clock/set", clock: { running: true, speed: SPEED, anchorMinutes: toMinutes(START), anchorMs: 0 } });

  const lines: string[] = [];
  const issues: string[] = [];
  const wallLog: [number, string][] = [];
  const actionableSince = new Map<string, number>(); // card id -> realMs it became actionable
  const actionableMin = new Map<string, number>(); // card id -> scenario minute it became actionable
  let lastWall = "";
  let lastPlan = "";
  let lastMinute = -1;
  let exitSentMs = 0;
  const end = toMinutes(scenario.end);

  for (let guard = 0; guard < 2_000_000; guard++) {
    let minute = scenarioMinutes(s.clock, realMs);
    const t = () => formatTime(scenarioMinutes(s.clock, realMs));

    // Player (same logic as the browser driver).
    const step = nextStep(s, minute, realMs);
    if (step?.kind === "fire") {
      const e = step.event;
      act({ type: "event/fire", event: e, nowMs: realMs });
      if (s.events.at(-1)?.skipped) {
        lines.push(`${t()}  SKIP    ${e.id} "${e.title}" (needs ${e.requires ?? `not ${e.unless}`})`);
        continue;
      }
      lines.push(`${t()}  SIGNAL  [${e.type}] ${e.title}`);
      if (e.card) lines.push(`${t()}    CARD  ${e.card.id} (${e.card.severity}${e.card.channels.length ? "" : ", ops only"}) "${e.card.title}"`);
      if (e.confirms) lines.push(`${t()}    ARTIST OK for ${e.confirms}`);
      if (!s.clock.running && s.clock.pausedFor) lines.push(`${t()}    CLOCK auto-paused for ${s.clock.pausedFor}`);
    } else if (step?.kind === "skip") {
      lines.push(`${t()}  SKIP    demo mode jumps to ${formatTime(step.to)}`);
      act({ type: "clock/set", clock: { running: true, anchorMinutes: step.to, anchorMs: realMs } });
    } else if (step?.kind === "end") {
      act({ type: "clock/set", clock: { running: false, anchorMinutes: step.at, anchorMs: realMs } });
      lines.push(`${t()}  END     clock stops`);
    }

    // Operator.
    for (const c of s.cards) {
      if (c.status !== "pending" || (c.needs_artist_ok && !c.artist_ok)) continue;
      if (!actionableSince.has(c.id)) {
        actionableSince.set(c.id, realMs);
        actionableMin.set(c.id, Math.floor(scenarioMinutes(s.clock, realMs)));
      }
      const paused = !s.clock.running && s.clock.pausedFor === c.id;
      const wait = Math.max(paused ? PRESENTER_TALK_SEC : 0, readSec) * 1000;
      if (realMs - actionableSince.get(c.id)! >= wait) {
        minute = scenarioMinutes(s.clock, realMs);
        const delay = Math.floor(minute) - toMinutes(c.detected_at!);
        const hold = (policy[c.id] ?? policy["*"])?.hold;
        if (hold) {
          act({ type: "card/dismiss", id: c.id, decision: hold, nowMs: realMs });
          lines.push(`${t()}  CLOSE   ${c.id} · "${hold}", nothing sent`);
          continue;
        }
        act({ type: "card/approve", id: c.id, sent_at: t(), sent_min: Math.floor(minute), nowMs: realMs });
        lines.push(`${t()}  ${c.channels.length ? "APPROVE" : "ACK    "} ${c.id} · ${delay} min after detection`);
        // The clock waits for public cards, so the night can't run on past an open decision
        // (a card waiting for the artist team counts from their OK).
        const late = Math.floor(minute) - actionableMin.get(c.id)!;
        if (c.channels.length && late > 1) issues.push(`${c.id} went out ${late} scenario min after ops could send it`);
        if (c.id === "c5") exitSentMs = realMs;
      }
    }
    // Paused for a card that can't be sent yet (waiting on the artist): talk, then press Start.
    const blockedPause = s.cards.find((c) => c.id === s.clock.pausedFor && c.needs_artist_ok && !c.artist_ok);
    if (!s.clock.running && blockedPause) {
      if (!actionableSince.has("__resume")) actionableSince.set("__resume", realMs);
      if (realMs - actionableSince.get("__resume")! >= PRESENTER_TALK_SEC * 1000) {
        lines.push(`${t()}  START   presenter resumes (${blockedPause.id} waits for artist OK)`);
        act({ type: "clock/set", clock: { running: true, anchorMinutes: scenarioMinutes(s.clock, realMs), anchorMs: realMs } });
        actionableSince.delete("__resume");
      }
    }

    // Screens, logged when they change, plus a heartbeat each scenario minute.
    minute = scenarioMinutes(s.clock, realMs);
    const wall = describeWall(wallContent(s, minute));
    if (wall !== lastWall) {
      lines.push(`${t()}  WALL    ${wall}`);
      wallLog.push([minute, wall]);
    }
    lastWall = wall;
    const plan = describePlan(planFor(s, minute));
    if (plan !== lastPlan) lines.push(`${t()}  PLAN    ${plan}`);
    lastPlan = plan;
    if (Math.floor(minute) !== lastMinute) {
      if (!lines.at(-1)?.startsWith(t())) lines.push(`${t()}  ·`);
      lastMinute = Math.floor(minute);
    }

    if (!s.clock.running && !s.clock.pausedFor && minute >= end) break;
    realMs += TICK_MS;
  }

  // Wall freshness: a "rain" message must not be on the wall after the all-clear or long after.
  for (const [m, w] of wallLog) {
    if (w.includes("Rain in 20") && m - toMinutes("22:40") > 40) issues.push(`Wall shows rain warning at ${formatTime(m)}`);
  }
  const pending = s.cards.filter((c) => c.status === "pending");
  if (pending.length) issues.push(`Cards never handled: ${pending.map((c) => c.id).join(", ")}`);
  return { lines, realSec: realMs / 1000, exitSentMs, s, issues, wallLog };
}

// ---- static checks on the script ------------------------------------------------------
const scriptIssues: string[] = [];
{
  const ids = new Set<string>();
  let prev = -1;
  for (const e of scenario.events) {
    const m = toMinutes(e.t, e.day);
    if (m < prev) scriptIssues.push(`event ${e.id} (${e.t}) is out of time order`);
    prev = m;
    const c = e.card;
    if (!c) continue;
    if (ids.has(c.id)) scriptIssues.push(`duplicate card id ${c.id}`);
    ids.add(c.id);
    if (c.channels.length && !c.message) scriptIssues.push(`card ${c.id} has channels but no message`);
    for (const l of LANGS) {
      if (c.message && !c.message[l]?.trim()) scriptIssues.push(`card ${c.id} has no ${l.toUpperCase()} text`);
      if (c.channels.includes("wall") && !c.wall?.[l]?.trim()) scriptIssues.push(`card ${c.id} has no short ${l.toUpperCase()} wall text`);
      const words = c.wall?.[l].split(/\s+/).filter((w) => w !== "·").length ?? 0;
      if (words > 14) scriptIssues.push(`card ${c.id} wall text (${l}) is ${words} words, too long for an LED wall`);
    }
  }
}

const demo = run(true);
const full = run(false);
const noSwap = run(true, { policy: { c2: { hold: "Wait and see" } } });
const closeAll = run(true, { policy: { "*": { hold: "closed by ops" } } });
const slow = run(true, { readSec: 90 }); // an operator who takes a minute and a half per card

// ---- invariants every night must keep, whatever ops decides ----------------------------
const invariantIssues: string[] = [];
for (const [name, r] of [["demo", demo], ["full", full], ["no-swap", noSwap], ["close-all", closeAll], ["slow", slow]] as const) {
  // the wall never says an artist is on stage while they are not on site
  for (const [m, w] of r.wallLog) {
    const on = w.match(/^NOW (.+?) ·/)?.[1];
    if (!on || on === "—" || on.endsWith("(DELAYED)")) continue;
    const leg = LEGS.find((l) => l.artist === on);
    if (leg && m < toMinutes(leg.onSite)) invariantIssues.push(`${name}: wall says NOW ${on} at ${formatTime(m)}, on site ${leg.onSite}`);
  }
  // every card is decided by the end of the night
  if (r.s.cards.some((c) => c.status === "pending")) invariantIssues.push(`${name}: a card is still open at the end`);
  // nothing was sent that ops closed
  for (const b of r.s.broadcasts) if (r.s.cards.find((c) => c.id === b.card_id)?.status === "dismissed") invariantIssues.push(`${name}: ${b.card_id} sent although closed`);
}
if (closeAll.s.broadcasts.length) invariantIssues.push(`close-all: ${closeAll.s.broadcasts.length} messages went out`);
if (gateQueueMin(closeAll.s, toMinutes("06:00")) <= gateQueueMin(demo.s, toMinutes("06:00")))
  invariantIssues.push(`close-all: the gates queue no longer without the exit plan`);

// ---- the night where ops says no to the swap --------------------------------------------
const decisionIssues: string[] = [];
{
  if (noSwap.s.cards.some((c) => c.id === "c4")) decisionIssues.push(`"NOVA on stage" card raised although the swap was never approved`);
  const novaNotHere = noSwap.wallLog.filter(([m, w]) => m >= toMinutes("23:00") && m < toMinutes("23:50") && w.includes("NOW NOVA") && !w.includes("DELAYED"));
  if (novaNotHere.length) decisionIssues.push(`Wall says NOW NOVA at ${formatTime(novaNotHere[0][0])} while NOVA is not on site`);
  if (!noSwap.wallLog.some(([, w]) => w.includes("NOVA (DELAYED)"))) decisionIssues.push(`Wall never shows NOVA as delayed`);
}

// ---- wall priority, supersede, late approval ---------------------------------------------
{
  const ev = (id: string) => scenario.events.find((e) => e.id === id)!;
  let s = initialState();
  const act = (a: Action) => (s = reduce(s, a));
  act({ type: "event/fire", event: ev("e4"), nowMs: 0 }); // c3 rain, high
  act({ type: "card/approve", id: "c3", sent_at: "22:40", sent_min: toMinutes("22:40"), nowMs: 1000 });
  act({
    type: "card/add",
    nowMs: 2000,
    card: { id: "ops-low", severity: "low", title: "On stage now", what_happened: "", options: [], needs_artist_ok: false, channels: ["wall"], message: ev("e4").card!.message, wall: { ro: "x", en: "ON STAGE", bg: "x", hu: "x", de: "x" } },
  });
  act({ type: "card/approve", id: "ops-low", sent_at: "22:42", sent_min: toMinutes("22:42"), nowMs: 3000 });
  const top = activeWall(s, toMinutes("22:45"))[0]?.card_id;
  if (top !== "c3") decisionIssues.push(`Priority: a newer low message replaced the rain warning on the wall (wall shows ${top})`);
  act({ type: "event/fire", event: ev("e5b"), nowMs: 4000 }); // all-clear, supersedes c3
  act({ type: "card/approve", id: "c3b", sent_at: "22:50", sent_min: toMinutes("22:50"), nowMs: 5000 });
  if (activeWall(s, toMinutes("22:51")).some((b) => b.card_id === "c3")) decisionIssues.push(`Supersede: rain warning still on the wall after the all-clear`);

  // The exit plan sent at 05:40 changes nothing before it was sent, and shortens the queues after.
  let late = initialState();
  late = reduce(late, { type: "event/fire", event: ev("e7"), nowMs: 0 });
  const none = late;
  late = reduce(late, { type: "card/approve", id: "c5", sent_at: "05:40", sent_min: toMinutes("05:40"), nowMs: 1000 });
  const at = (x: string) => toMinutes(x);
  if (crowdOnSite(late, at("05:35")) !== crowdOnSite(none, at("05:35")) || gateQueueMin(late, at("05:35")) !== gateQueueMin(none, at("05:35")))
    decisionIssues.push(`Late approval: the exit plan sent at 05:40 changed the site at 05:35`);
  if (!(gateQueueMin(late, at("06:00")) < gateQueueMin(none, at("06:00"))))
    decisionIssues.push(`Late approval: the exit plan sent at 05:40 did not shorten the gate queues by 06:00`);
}
const fmt = (sec: number) => `${Math.floor(sec / 60)} min ${Math.round(sec % 60)} s`;
const flagged = (r: Run, id: string) => r.lines.find((l) => l.includes(`CARD  ${id} `))?.slice(0, 5);

const exitSentSec = (r: Run) => r.exitSentMs / 1000;
const summary = [
  `Night ${START} → ${scenario.end} at ${SPEED}×, ${scenario.events.length} events`,
  `Demo mode (skip quiet time): ${fmt(exitSentSec(demo))} from Start to the exit message, ${fmt(demo.realSec)} incl. exit finale`,
  `Full length:                 ${fmt(full.realSec)} real time`,
  `Late jet first flagged to ops at ${flagged(full, "c0")}, public card at ${flagged(full, "c2")}`,
  `Cards handled: ${full.s.cards.filter((c) => c.status === "approved").length}/${full.s.cards.length} · broadcasts: ${full.s.broadcasts.length}`,
  `Close-all night: ${closeAll.s.cards.length} cards, ${closeAll.s.broadcasts.length} broadcasts, events skipped: ${closeAll.s.events.filter((e) => e.skipped).map((e) => e.id).join(", ") || "none"}`,
  `Slow operator (90 s a card): ${fmt(exitSentSec(slow))} from Start to the exit message`,
  `No-swap night: ${noSwap.s.cards.length} cards, ${noSwap.s.broadcasts.length} broadcasts, events skipped: ${noSwap.s.events.filter((e) => e.skipped).map((e) => e.id).join(", ") || "none"}`,
];
const issues = [
  ...scriptIssues.map((x) => `Script: ${x}`),
  ...demo.issues.map((x) => `Demo run: ${x}`),
  ...full.issues.map((x) => `Full run: ${x}`),
  ...noSwap.issues.map((x) => `No-swap run: ${x}`),
  ...closeAll.issues.map((x) => `Close-all run: ${x}`),
  ...slow.issues.map((x) => `Slow-operator run: ${x}`),
  ...invariantIssues.map((x) => `Invariant: ${x}`),
  ...decisionIssues.map((x) => `Decisions: ${x}`),
];

const collapse = (lines: string[]) => {
  const out: string[] = [];
  let quiet = "";
  for (const l of lines) {
    if (l.endsWith("·")) {
      quiet ||= l.slice(0, 5);
      continue;
    }
    if (quiet) {
      out.push(`${quiet}…  (quiet)`);
      quiet = "";
    }
    out.push(l);
  }
  return out;
};

mkdirSync("sim", { recursive: true });
writeFileSync(
  "sim/day-simulation.md",
  [
    "# Houston day simulation",
    "",
    ...summary.map((x) => `- ${x}`),
    "",
    "## Issues found automatically",
    ...(issues.length ? issues.map((x) => `- ${x}`) : ["- none"]),
    "",
    "## Demo mode run",
    "```",
    ...collapse(demo.lines),
    "```",
    "",
    "## Ops says no to the swap (demo mode)",
    "```",
    ...collapse(noSwap.lines),
    "```",
    "",
    "## Full-length run, minute by minute",
    "```",
    ...full.lines,
    "```",
  ].join("\n"),
);
console.log(summary.join("\n"));
console.log("\nISSUES\n" + (issues.join("\n") || "none"));
console.log("\nFULL RUN (quiet minutes collapsed)\n" + collapse(full.lines).join("\n"));
