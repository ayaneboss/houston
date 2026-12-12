/**
 * Headless full-day simulation: runs the real reducer + player logic minute by minute
 * from 14:00 to the end of the night, with a scripted ops operator, and logs what every
 * screen shows. Run: bun scripts/simulate-day.ts [startHH:MM]
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { formatTime, initialState, reduce, scenarioMinutes } from "../lib/reducer";
import { nextStep } from "../lib/player-core";
import { getScenario, toMinutes } from "../lib/scenarios";
import { LANGS, type Action, type HoustonState } from "../lib/types";

const START = process.argv[2] ?? "14:00";
const SPEED = 60 as const; // what the live demo uses
const OPERATOR_READ_MIN = 1; // scenario minutes ops takes to read a card when the clock runs
const PRESENTER_TALK_SEC = 20; // real seconds the presenter talks while the clock is auto-paused

let realMs = 0;
let s: HoustonState = initialState();
const act = (a: Action) => (s = reduce(s, a));
const scenario = getScenario(s.scenario);

act({ type: "clock/set", clock: { running: true, speed: SPEED, anchorMinutes: toMinutes(START), anchorMs: 0 } });

const lines: string[] = [];
const issues: string[] = [];
const log = (t: string, msg: string) => lines.push(`${t}  ${msg}`);
const seenCards = new Map<string, number>(); // card id -> scenario minute it became actionable
const pausedReal: { card: string; sec: number }[] = [];
let wallIdleMin = 0;
let lastWall = "";
let lastPhoneCount = 0;
let lastEventCount = 0;

// ---- static checks on the script ------------------------------------------------------
{
  const ids = new Set<string>();
  let prev = -1;
  for (const e of scenario.events) {
    const m = toMinutes(e.t, e.day);
    if (m < prev) issues.push(`Script: event ${e.id} (${e.t}) is out of time order`);
    prev = m;
    if (e.card) {
      if (ids.has(e.card.id)) issues.push(`Script: duplicate card id ${e.card.id}`);
      ids.add(e.card.id);
      for (const l of LANGS)
        if (!e.card.message[l]?.trim()) issues.push(`Script: card ${e.card.id} has no ${l.toUpperCase()} text`);
    }
    if (e.confirms && !scenario.events.some((x) => x.card?.id === e.confirms))
      issues.push(`Script: ${e.id} confirms unknown card ${e.confirms}`);
  }
}

// ---- minute-by-minute loop -------------------------------------------------------------
const end = toMinutes(scenario.end);
for (let guard = 0; guard < 5000; guard++) {
  const minute = scenarioMinutes(s.clock, realMs);
  const t = formatTime(minute);

  // Player: fire everything that is due (same logic as the browser driver).
  for (let step = nextStep(s, minute); step; step = nextStep(s, scenarioMinutes(s.clock, realMs))) {
    if (step.kind === "fire") {
      act({ type: "event/fire", event: step.event, nowMs: realMs });
      const e = step.event;
      log(t, `SIGNAL  [${e.type}] ${e.title}`);
      if (e.card) log(t, `  CARD  ${e.card.id} (${e.card.severity}) "${e.card.title}" → ${e.card.channels.join(", ")}`);
      if (e.confirms) log(t, `  ARTIST OK received for ${e.confirms}`);
      if (!s.clock.running && s.clock.pausedFor) log(t, `  CLOCK auto-paused for ${s.clock.pausedFor}`);
    } else {
      act({ type: "clock/set", clock: { running: false, anchorMinutes: step.at, anchorMs: realMs } });
      log(t, "END     scenario over, clock stopped");
    }
  }

  // Operator.
  for (const c of s.cards) {
    if (c.status !== "pending") continue;
    const actionable = !c.needs_artist_ok || c.artist_ok;
    if (!actionable) continue;
    if (!seenCards.has(c.id)) seenCards.set(c.id, Math.floor(minute));
    const paused = !s.clock.running && s.clock.pausedFor === c.id;
    if (paused || Math.floor(minute) - seenCards.get(c.id)! >= OPERATOR_READ_MIN) {
      if (paused) {
        realMs += PRESENTER_TALK_SEC * 1000;
        pausedReal.push({ card: c.id, sec: PRESENTER_TALK_SEC });
      }
      act({ type: "card/approve", id: c.id, sent_at: t, nowMs: realMs });
      const det = s.cards.find((x) => x.id === c.id)!.detected_at!;
      const delay = Math.floor(minute) - toMinutes(det);
      log(t, `APPROVE ${c.id} recommended option "${c.options.find((o) => o.recommended)?.label}" · ${delay} min after detection`);
    }
  }
  // Paused for a card that can't be approved yet (waiting on the artist): presenter talks, then presses Start.
  if (!s.clock.running && s.clock.pausedFor) {
    realMs += PRESENTER_TALK_SEC * 1000;
    pausedReal.push({ card: s.clock.pausedFor, sec: PRESENTER_TALK_SEC });
    log(t, `START   presenter resumes the clock (${s.clock.pausedFor} still waiting for the artist team)`);
    act({ type: "clock/set", clock: { running: true, anchorMinutes: minute, anchorMs: realMs } });
  }

  // What each screen shows this minute.
  const wall = s.broadcasts.filter((b) => b.channels.includes("wall")).at(-1);
  const wallText = wall ? wall.message.en : "(idle logo)";
  if (!wall) wallIdleMin++;
  if (wallText !== lastWall) log(t, `WALL    ${wallText}`);
  lastWall = wallText;
  const pushes = s.broadcasts.filter((b) => b.channels.includes("push"));
  if (pushes.length !== lastPhoneCount) log(t, `PHONE   push #${pushes.length}: ${pushes.at(-1)!.message.en}`);
  lastPhoneCount = pushes.length;
  if (s.events.length === lastEventCount && !lines.at(-1)?.startsWith(t)) lines.push(`${t}  ·`);
  lastEventCount = s.events.length;

  if (!s.clock.running && !s.clock.pausedFor) break; // ended
  if (minute >= end + 1) break;
  realMs += 60000 / SPEED; // one scenario minute
}

// ---- analysis --------------------------------------------------------------------------
const startMin = toMinutes(START);
const allTimes = [startMin, ...scenario.events.map((e) => toMinutes(e.t, e.day)), end];
for (let i = 1; i < allTimes.length; i++) {
  const gap = allTimes[i] - allTimes[i - 1];
  if (gap >= 60)
    issues.push(
      `Quiet stretch ${formatTime(allTimes[i - 1])}–${formatTime(allTimes[i])}: ${gap} min with no signal (${Math.round(
        (gap * 60) / SPEED,
      )} s of dead air at ${SPEED}×)`,
    );
}
const pending = s.cards.filter((c) => c.status === "pending");
if (pending.length) issues.push(`Cards never sent: ${pending.map((c) => c.id).join(", ")}`);
const realTotal = realMs / 1000;

const summary = [
  `Simulated ${START} → ${scenario.end} (${end - startMin} scenario minutes) at ${SPEED}×`,
  `Real time to play it: ${Math.floor(realTotal / 60)} min ${Math.round(realTotal % 60)} s (incl. ${pausedReal.length} presenter pauses)`,
  `At 10×: ${Math.round((end - startMin) * 6 / 60)} min · at 1×: ${((end - startMin) / 60).toFixed(1)} h`,
  `Signals fired: ${s.events.length}/${scenario.events.length} · cards sent: ${s.cards.filter((c) => c.status === "approved").length}/${s.cards.length}`,
  `Wall idle (logo only): ${wallIdleMin} of ${end - startMin} min`,
  `Phone pushes: ${lastPhoneCount}`,
];

const out = [
  "# Houston day simulation",
  "",
  ...summary.map((x) => `- ${x}`),
  "",
  "## Issues found automatically",
  ...(issues.length ? issues.map((x) => `- ${x}`) : ["- none"]),
  "",
  "## Minute by minute",
  "```",
  ...lines,
  "```",
].join("\n");

mkdirSync("sim", { recursive: true });
writeFileSync("sim/day-simulation.md", out);
console.log(summary.join("\n"));
console.log("\nISSUES\n" + (issues.join("\n") || "none"));
console.log("\nEVENT LOG (quiet minutes collapsed)");
let quietFrom = "";
for (const l of lines) {
  if (l.endsWith("·")) {
    quietFrom ||= l.slice(0, 5);
    continue;
  }
  if (quietFrom) {
    console.log(`${quietFrom}…  (quiet)`);
    quietFrom = "";
  }
  console.log(l);
}
