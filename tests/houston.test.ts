// Unit tests for the logic every screen shares: the reducer, the wall, the lineup, Ask Houston,
// the composer and the live-watch rules. Run with `npm test` (bun's runner, node:test API).
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { conditionHolds, initialState, reduce } from "../lib/reducer";
import { activeWall, effectiveLineup, nowNext, wallContent } from "../lib/live";
import { crowdOnSite, gateQueueMin } from "../lib/festival";
import { exitCurves } from "../lib/crowd/exit-run";
import { GATE_QUEUE_MIN, ON_SITE } from "../lib/crowd/exit-curves";
import { impactRuns } from "../lib/crowd/impact-run";
import { IMPACT } from "../lib/crowd/impact";
import { getScenario, toMinutes } from "../lib/scenarios";
import { understand } from "../lib/ask";
import { isCritical, lineupChanges } from "../lib/graphics/compose";
import { DEMO_RULES, findWeather, type ForecastHour } from "../lib/watch";
import type { Action, HoustonState, SituationCard } from "../lib/types";

const scenario = getScenario(initialState().scenario);
const ev = (id: string) => scenario.events.find((e) => e.id === id)!;
const M = (t: string) => toMinutes(t);
const play = (s: HoustonState, ...actions: Action[]) => actions.reduce(reduce, s);
const fire = (id: string, nowMs = 0, silent = false): Action => ({ type: "event/fire", event: ev(id), nowMs, silent });
const approve = (id: string, at: string, nowMs = 0): Action => ({ type: "card/approve", id, sent_at: at, sent_min: M(at), nowMs, by: "Test" });
const running = (s: HoustonState, at: string) => reduce(s, { type: "clock/set", clock: { running: true, speed: 60, anchorMinutes: M(at), anchorMs: 0 } });
const card = (s: HoustonState, id: string) => s.cards.find((c) => c.id === id);
const opsCard = (id: string, patch: Partial<SituationCard> = {}): Omit<SituationCard, "status"> => ({
  id,
  severity: "low",
  title: id,
  what_happened: "",
  options: [],
  needs_artist_ok: false,
  channels: ["wall", "push"],
  message: { ro: id, en: id, bg: id, hu: id, de: id },
  wall: { ro: id, en: id, bg: id, hu: id, de: id },
  ...patch,
});

describe("reducer", () => {
  test("every change bumps the version; a no-op returns the same state", () => {
    const s0 = initialState();
    const s1 = reduce(s0, fire("e1"));
    assert.equal(s1.version, 1);
    assert.equal(reduce(s1, fire("e1")), s1); // same event twice
    assert.equal(reduce(s1, { type: "card/dismiss", id: "nope", nowMs: 0 }), s1);
  });

  test("a public card stops the clock; approving it sends, names the operator and restarts the clock", () => {
    let s = running(initialState(), "15:59");
    s = reduce(s, fire("e1", 1000));
    assert.equal(s.clock.running, false);
    assert.equal(s.clock.pausedFor, "c1");
    s = reduce(s, approve("c1", "16:00", 5000));
    assert.equal(s.clock.running, true);
    assert.equal(card(s, "c1")?.decided_by, "Test");
    assert.equal(s.broadcasts[0].sent_by, "Test");
    assert.equal(s.broadcasts[0].severity, "medium");
  });

  test("an ops-only card does not stop the clock", () => {
    const s = reduce(running(initialState(), "19:14"), fire("e1b"));
    assert.equal(s.clock.running, true);
  });

  test("closing a card sends nothing, keeps the decision and restarts the clock", () => {
    let s = reduce(running(initialState(), "15:59"), fire("e1"));
    s = reduce(s, { type: "card/dismiss", id: "c1", decision: "Do nothing", nowMs: 1, by: "Test" });
    assert.equal(card(s, "c1")?.status, "dismissed");
    assert.equal(card(s, "c1")?.decision, "Do nothing");
    assert.equal(s.broadcasts.length, 0);
    assert.equal(s.clock.running, true);
  });

  test("an announcement written instead of a card replaces it and takes over the paused clock", () => {
    let s = reduce(running(initialState(), "15:59"), fire("e1"));
    s = reduce(s, { type: "card/add", card: opsCard("ops-1"), nowMs: 2, replaces: { id: "c1", decision: "Add extra 39B buses" } });
    assert.equal(card(s, "c1")?.status, "dismissed");
    assert.equal(card(s, "c1")?.replaced_by, "ops-1");
    assert.equal(s.clock.pausedFor, "ops-1");
  });

  test("the artist team's OK stops the clock again for the card it unblocks", () => {
    let s = running(initialState(), "20:14");
    s = reduce(s, fire("e2", 0)); // c2 waits for the OK, clock pauses
    s = reduce(s, { type: "clock/set", clock: { running: true, anchorMinutes: M("20:15"), anchorMs: 0 } });
    s = reduce(s, fire("e3", 1));
    assert.equal(card(s, "c2")?.artist_ok, true);
    assert.equal(s.clock.pausedFor, "c2");
  });

  test("scripted events follow decisions: no swap, no 'NOVA on stage'", () => {
    let s = play(initialState(), fire("e2"), fire("e3"));
    s = reduce(s, { type: "card/dismiss", id: "c2", decision: "Wait and see", nowMs: 0 });
    assert.equal(conditionHolds(s, ev("e6")), false);
    s = reduce(s, fire("e6"));
    assert.equal(card(s, "c4"), undefined);
    assert.equal(s.events.find((e) => e.id === "e6")?.skipped, true);
  });

  test("withdrawing a sent card takes it off the wall and undoes its set-time change", () => {
    let s = play(initialState(), fire("e2"), fire("e3"), approve("c2", "20:20"));
    assert.equal(effectiveLineup(s).find((l) => l.artist === "NOVA")?.time, "00:30");
    s = reduce(s, { type: "card/withdraw", id: "c2", nowMs: 9, by: "Test" });
    assert.equal(card(s, "c2")?.status, "withdrawn");
    assert.equal(effectiveLineup(s).find((l) => l.artist === "NOVA")?.time, "23:00");
    assert.equal(activeWall(s, M("20:21")).length, 0);
  });
});

describe("wall", () => {
  test("a newer, lesser message does not push a storm warning off the wall", () => {
    let s = play(initialState(), fire("e4"), approve("c3", "22:40"));
    s = play(s, { type: "card/add", card: opsCard("ops-low"), nowMs: 0 }, approve("ops-low", "22:42"));
    assert.equal(activeWall(s, M("22:45"))[0].card_id, "c3");
  });

  test("the all-clear ends the rain warning", () => {
    const s = play(initialState(), fire("e4"), approve("c3", "22:40"), fire("e5b"), approve("c3b", "23:20"));
    const w = wallContent(s, M("23:21"));
    assert.equal(w.kind === "message" && w.broadcast.card_id, "c3b");
  });

  test("a late headliner shows as delayed, not as on stage", () => {
    const { now } = nowNext(initialState(), M("23:10")); // no swap approved: NOVA's slot, NOVA in a car
    assert.equal(now?.artist, "NOVA");
    assert.equal(now?.late, true);
    assert.equal(nowNext(initialState(), M("23:55")).now?.late, false); // on site 23:50
  });
});

describe("the exit", () => {
  test("an exit plan sent at 05:40 changes nothing before 05:40, and shortens the queues after", () => {
    const none = reduce(initialState(), fire("e7"));
    const late = reduce(none, approve("c5", "05:40"));
    assert.equal(crowdOnSite(late, M("05:35")), crowdOnSite(none, M("05:35")));
    assert.equal(gateQueueMin(late, M("05:35")), gateQueueMin(none, M("05:35")));
    assert.ok(gateQueueMin(late, M("06:00")) < gateQueueMin(none, M("06:00")));
  });

  test("once the gates have jammed, a plan can't undo the queue", () => {
    const none = reduce(initialState(), fire("e7"));
    const late = reduce(none, approve("c5", "06:10"));
    assert.equal(gateQueueMin(late, M("06:30")), gateQueueMin(none, M("06:30")));
  });

  test("with the plan sent at 05:30 nobody queues long and the site is empty by 07:30", () => {
    const plan = play(initialState(), fire("e7"), approve("c5", "05:30"));
    const worst = Math.max(...Array.from({ length: 121 }, (_, i) => gateQueueMin(plan, M("05:30") + i)));
    assert.ok(worst <= 25, `worst queue ${worst} min`);
    assert.ok(crowdOnSite(plan, M("07:30")) < 1);
  });

  test("the dashboard table is what the crowd simulation does today", { timeout: 60_000 }, () => {
    const c = exitCurves();
    assert.deepEqual({ plan: c.plan.onSite, none: c.none.onSite }, ON_SITE, "run `bun scripts/exit-curves.ts`");
    assert.deepEqual({ plan: c.plan.queue, none: c.none.queue }, GATE_QUEUE_MIN, "run `bun scripts/exit-curves.ts`");
  });
});

describe("night report", () => {
  test("the with/without table matches the crowd simulation (run bun scripts/impact.ts if not)", { timeout: 60_000 }, () => {
    assert.deepEqual(impactRuns(), JSON.parse(JSON.stringify(IMPACT)));
  });
  test("with Houston the fullest shelter, the medics and the exit all do better", () => {
    assert.ok(IMPACT.storm.with.fullestShare < IMPACT.storm.without.fullestShare);
    assert.ok(IMPACT.storm.with.beyondCapacity < IMPACT.storm.without.beyondCapacity);
    assert.ok(IMPACT.sos.with.medicMin < IMPACT.sos.without.medicMin);
    assert.ok(IMPACT.exit.with.emptyMin < IMPACT.exit.without.emptyMin);
  });
});

describe("Ask Houston", () => {
  const A = ["NOVA", "ECHO 9", "KAIRA"];
  const cases: [string, string | null][] = [
    ["where are the toilets?", "toilets"],
    ["wo ist das Klo", "toilets"],
    ["unde găsesc apă?", "water"],
    ["how do I top up my card", "money"],
    ["Karte aufladen", "money"],
    ["where can I charge my phone", "charge"],
    ["Handy aufladen", "charge"],
    ["I lost my friends", "lost"],
    ["elvesztettem a barátaimat", "lost"],
    ["who is on now?", "now"],
    ["when is NOVA?", "artist"],
    ["is it going to rain?", "shelter"],
    ["how do I get home", "exit"],
    ["I need a doctor", "help"],
    ["where is the toilet now", "toilets"],
    ["charge my phone before I go home", "charge"],
    ["what can I discover here?", null],
  ];
  for (const [q, want] of cases) test(`"${q}" → ${want}`, () => assert.equal(understand(q, A).intent, want));
});

describe("composer", () => {
  const main = scenario.lineup.map((l) => l.artist);
  test("new set times move the Main Stage timetable", () => {
    assert.deepEqual(lineupChanges({ id: "new-times", vars: { other: "echo 9", other_time: "23:00", artist: "NOVA", time: "0:30" } }, main), [
      { artist: "ECHO 9", time: "23:00" },
      { artist: "NOVA", time: "00:30" },
    ]);
  });
  test("unknown artists, other stages and bad times change nothing", () => {
    assert.deepEqual(lineupChanges({ id: "delay", vars: { artist: "SOMEONE", time: "23:00", stage: "Main Stage" } }, main), []);
    assert.deepEqual(lineupChanges({ id: "delay", vars: { artist: "NOVA", time: "23:00", stage: "Orbit Stage" } }, main), []);
    assert.deepEqual(lineupChanges({ id: "delay", vars: { artist: "NOVA", time: "late", stage: "Main Stage" } }, main), []);
  });
  test("evacuation is critical, rain is not", () => {
    assert.equal(isCritical({ kind: "template", id: "evacuate", vars: {} }), true);
    assert.equal(isCritical({ kind: "template", id: "rain", vars: { mins: "20", place: "Arena hall" } }), false);
  });
});

describe("live watch rules", () => {
  const hour = (minsAhead: number, patch: Partial<ForecastHour>): ForecastHour => ({
    iso: "",
    ms: minsAhead * 60000,
    t: "",
    temp: 20,
    prob: 0,
    mm: 0,
    code: 0,
    gust: 0,
    ...patch,
  });
  test("a thunderstorm covers the rain card; wind and heat are separate", () => {
    const found = findWeather([hour(30, { code: 95, mm: 4 }), hour(90, { gust: 60 }), hour(120, { temp: 33 })], 0, DEMO_RULES);
    assert.deepEqual(
      found.map((f) => f.kind),
      ["lightning", "wind", "heat"],
    );
  });
  test("nothing beyond three hours", () => {
    assert.equal(findWeather([hour(240, { mm: 5 })], 0, DEMO_RULES).length, 0);
  });
});
