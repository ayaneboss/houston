import { DEFAULT_SCENARIO, getScenario, toMinutes } from "./scenarios";
import type { Action, Clock, HoustonState } from "./types";

export const initialState = (scenario = DEFAULT_SCENARIO): HoustonState => ({
  version: 0,
  scenario,
  autoPause: true,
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
  const m = Math.floor(minutes) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

const pauseAt = (minutes: number, nowMs: number, pausedFor?: string): Partial<Clock> => ({
  running: false,
  anchorMinutes: minutes,
  anchorMs: nowMs,
  pausedFor,
});

/** Pure reducer: every transport (tabs, Supabase) applies the same actions. */
export function reduce(state: HoustonState, action: Action): HoustonState {
  const next = ((): HoustonState => {
    switch (action.type) {
      case "reset":
        return { ...initialState(action.scenario ?? state.scenario), autoPause: state.autoPause };

      case "clock/set":
        return { ...state, clock: { ...state.clock, pausedFor: undefined, ...action.clock } };

      case "autopause/set":
        return { ...state, autoPause: action.on };

      case "event/fire": {
        const { event, nowMs } = action;
        if (state.events.some((e) => e.id === event.id)) return state;
        const { card, ...fired } = event;
        let cards = state.cards;
        let clock = state.clock;
        if (event.confirms) {
          cards = cards.map((c) => (c.id === event.confirms ? { ...c, artist_ok: true } : c));
        }
        if (card && !cards.some((c) => c.id === card.id)) {
          cards = [...cards, { ...card, status: "pending", artist_ok: false, detected_at: event.t }];
          // Give the presenter time to talk: stop the clock on a new high-severity card.
          if (state.autoPause && !action.silent && card.severity === "high" && clock.running) {
            clock = { ...clock, ...pauseAt(toMinutes(event.t, event.day), nowMs, card.id) };
          }
        }
        return { ...state, events: [...state.events, fired], cards, clock };
      }

      case "card/approve": {
        const card = state.cards.find((c) => c.id === action.id);
        if (!card || card.status === "approved") return state;
        if (card.needs_artist_ok && !card.artist_ok) return state;
        // If the clock stopped for this card, approving it carries the night on.
        const clock =
          state.clock.pausedFor === card.id
            ? { ...state.clock, running: true, anchorMs: action.nowMs, pausedFor: undefined }
            : state.clock;
        return {
          ...state,
          clock,
          cards: state.cards.map((c) => (c.id === action.id ? { ...c, status: "approved" } : c)),
          broadcasts: [
            ...state.broadcasts,
            { card_id: card.id, sent_at: action.sent_at, channels: card.channels, message: card.message },
          ],
        };
      }
    }
  })();
  return next === state ? state : { ...next, version: state.version + 1 };
}
