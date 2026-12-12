import { DEFAULT_SCENARIO, getScenario, toMinutes } from "./scenarios";
import type { Action, Clock, HoustonState, SituationCard } from "./types";

/** Real ms the demo lingers after something changes before it may skip ahead. */
export const HOLD_AFTER_SIGNAL_MS = 3000;
export const HOLD_AFTER_SEND_MS = 6000;

export const initialState = (scenario = DEFAULT_SCENARIO): HoustonState => ({
  version: 0,
  scenario,
  autoPause: true,
  skipQuiet: true,
  holdUntilMs: 0,
  clock: { running: false, speed: 60, anchorMinutes: toMinutes(getScenario(scenario).start), anchorMs: 0 },
  events: [],
  cards: [],
  broadcasts: [],
});

/** Current scenario time in minutes (can exceed 1440 after midnight). */
export function scenarioMinutes(clock: Clock, nowMs = Date.now()): number {
  if (!clock.running) return clock.anchorMinutes;
  return clock.anchorMinutes + ((nowMs - clock.anchorMs) / 60000) * clock.speed;
}

export function formatTime(minutes: number): string {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/**
 * Cards that stop the clock until someone decides: everything meant for the public, and every
 * high-severity card. While the clock waits, the night can't run on past a decision nobody made,
 * and "time to approval" is the operator's real reaction time.
 */
export const pausesFor = (card: Pick<SituationCard, "severity" | "channels">) =>
  card.severity === "high" || card.channels.length > 0;

/** A scripted event plays only if its condition holds (e.g. "NOVA on stage" needs the swap approved). */
export function conditionHolds(s: HoustonState, e: { requires?: string; unless?: string }) {
  const approved = (id: string) => s.cards.some((c) => c.id === id && c.status === "approved");
  return (!e.requires || approved(e.requires)) && (!e.unless || !approved(e.unless));
}

/** Pure reducer: every transport (tabs, Supabase) and the simulator apply the same actions. */
export function reduce(state: HoustonState, action: Action): HoustonState {
  const next = ((): HoustonState => {
    switch (action.type) {
      case "reset": {
        const fresh = initialState(action.scenario ?? state.scenario);
        return { ...fresh, autoPause: state.autoPause, skipQuiet: state.skipQuiet };
      }

      case "clock/set":
        return { ...state, clock: { ...state.clock, pausedFor: undefined, ...action.clock } };

      case "autopause/set":
        return { ...state, autoPause: action.on };

      case "skipquiet/set":
        return { ...state, skipQuiet: action.on };

      case "event/fire": {
        const { event, nowMs } = action;
        if (state.events.some((e) => e.id === event.id)) return state;
        const { card, ...fired } = event;
        // The script reacts to decisions: an event whose condition failed passes without effect.
        if (!conditionHolds(state, event)) return { ...state, events: [...state.events, { ...fired, skipped: true }] };
        let cards = state.cards;
        let clock = state.clock;
        if (event.confirms) {
          cards = cards.map((c) => (c.id === event.confirms ? { ...c, artist_ok: true } : c));
          // The artist's OK makes a waiting card sendable: stop the clock again until ops decides.
          const ready = cards.find((c) => c.id === event.confirms && c.status === "pending");
          if (ready && state.autoPause && !action.silent && pausesFor(ready) && clock.running)
            clock = { ...clock, running: false, anchorMinutes: toMinutes(event.t, event.day), anchorMs: nowMs, pausedFor: ready.id };
        }
        if (card && !cards.some((c) => c.id === card.id)) {
          cards = [...cards, { ...card, status: "pending", artist_ok: false, detected_at: event.t, detected_ms: nowMs }];
          if (state.autoPause && !action.silent && pausesFor(card) && clock.running) {
            clock = {
              ...clock,
              running: false,
              anchorMinutes: toMinutes(event.t, event.day),
              anchorMs: nowMs,
              pausedFor: card.id,
            };
          }
        }
        const holdUntilMs = action.silent ? state.holdUntilMs : Math.max(state.holdUntilMs, nowMs + HOLD_AFTER_SIGNAL_MS);
        return { ...state, events: [...state.events, fired], cards, clock, holdUntilMs };
      }

      case "card/add": {
        const { card, event, nowMs, replaces } = action;
        if (state.cards.some((c) => c.id === card.id)) return state;
        const events = event && !state.events.some((e) => e.id === event.id) ? [...state.events, event] : state.events;
        let cards = state.cards;
        let clock = state.clock;
        if (replaces) {
          cards = cards.map((c) =>
            c.id === replaces.id && c.status === "pending"
              ? { ...c, status: "dismissed", decision: replaces.decision, replaced_by: card.id, decided_ms: nowMs, decided_by: action.by }
              : c,
          );
        }
        // The clock that waited for the replaced card now waits for its replacement.
        if (replaces && clock.pausedFor === replaces.id) clock = { ...clock, pausedFor: card.id };
        else if (state.autoPause && clock.running && pausesFor(card))
          clock = { ...clock, running: false, anchorMinutes: scenarioMinutes(clock, nowMs), anchorMs: nowMs, pausedFor: card.id };
        return {
          ...state,
          events,
          clock,
          cards: [...cards, { ...card, status: "pending", artist_ok: false, detected_ms: nowMs }],
          holdUntilMs: Math.max(state.holdUntilMs, nowMs + HOLD_AFTER_SIGNAL_MS),
        };
      }

      case "card/dismiss": {
        const card = state.cards.find((c) => c.id === action.id);
        if (!card || card.status !== "pending") return state;
        const clock =
          state.clock.pausedFor === card.id
            ? { ...state.clock, running: true, anchorMs: action.nowMs, pausedFor: undefined }
            : state.clock;
        return {
          ...state,
          clock,
          holdUntilMs: Math.max(state.holdUntilMs, action.nowMs + HOLD_AFTER_SIGNAL_MS),
          cards: state.cards.map((c) =>
            c.id === card.id
              ? { ...c, status: "dismissed", decision: action.decision, decided_ms: action.nowMs, decided_by: action.by }
              : c,
          ),
        };
      }

      case "card/withdraw": {
        const card = state.cards.find((c) => c.id === action.id);
        if (!card || card.status !== "approved") return state;
        return {
          ...state,
          cards: state.cards.map((c) =>
            c.id === card.id ? { ...c, status: "withdrawn", decided_ms: action.nowMs, decided_by: action.by } : c,
          ),
          broadcasts: state.broadcasts.map((b) => (b.card_id === card.id ? { ...b, withdrawn_ms: action.nowMs } : b)),
        };
      }

      case "card/approve": {
        const card = state.cards.find((c) => c.id === action.id);
        if (!card || card.status !== "pending") return state;
        if (card.needs_artist_ok && !card.artist_ok) return state;
        // If the clock stopped for this card, approving it carries the night on.
        const clock =
          state.clock.pausedFor === card.id
            ? { ...state.clock, running: true, anchorMs: action.nowMs, pausedFor: undefined }
            : state.clock;
        // Ops-only cards (no channels) are acknowledged; nothing goes to the public.
        const broadcasts =
          card.channels.length && card.message
            ? [
                ...state.broadcasts,
                {
                  card_id: card.id,
                  sent_at: action.sent_at,
                  sent_min: action.sent_min,
                  channels: card.channels,
                  message: card.message,
                  wall: card.wall,
                  wall_ttl_min: card.wall_ttl_min,
                  severity: card.severity,
                  supersedes: card.supersedes,
                  detected_ms: card.detected_ms,
                  sent_ms: action.nowMs,
                  sent_by: action.by,
                },
              ]
            : state.broadcasts;
        return {
          ...state,
          clock,
          holdUntilMs: Math.max(state.holdUntilMs, action.nowMs + (broadcasts === state.broadcasts ? HOLD_AFTER_SIGNAL_MS : HOLD_AFTER_SEND_MS)),
          cards: state.cards.map((c) =>
            c.id === action.id ? { ...c, status: "approved", decided_ms: action.nowMs, decided_by: action.by } : c,
          ),
          broadcasts,
        };
      }
    }
  })();
  return next === state ? state : { ...next, version: state.version + 1 };
}
