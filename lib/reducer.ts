import type { Action, HoustonState } from "./types";

export const initialState = (): HoustonState => ({
  version: 0,
  scenario: "beach-please-2027",
  clock: { running: false, speed: 60, anchorMinutes: 16 * 60, anchorMs: Date.now() },
  events: [],
  cards: [],
  broadcasts: [],
});

/** Pure reducer: every transport (tabs today, Supabase later) applies the same actions. */
export function reduce(state: HoustonState, action: Action): HoustonState {
  const next = ((): HoustonState => {
    switch (action.type) {
      case "reset":
        return initialState();
      case "clock/set":
        return { ...state, clock: { ...state.clock, ...action.clock } };
      case "event/fire":
        return { ...state, events: [...state.events, action.event] };
      case "card/add":
        if (state.cards.some((c) => c.id === action.card.id)) return state;
        return { ...state, cards: [...state.cards, action.card] };
      case "card/approve": {
        const card = state.cards.find((c) => c.id === action.id);
        if (!card || card.status === "approved") return state;
        return {
          ...state,
          cards: state.cards.map((c) => (c.id === action.id ? { ...c, status: "approved" } : c)),
          broadcasts: [
            ...state.broadcasts,
            { card_id: card.id, sent_at: action.sent_at, message: card.message },
          ],
        };
      }
    }
  })();
  return next === state ? state : { ...next, version: state.version + 1 };
}

/** Current scenario time in minutes since midnight (can exceed 24h for after-midnight). */
export function scenarioMinutes(clock: HoustonState["clock"], nowMs = Date.now()): number {
  if (!clock.running) return clock.anchorMinutes;
  return clock.anchorMinutes + ((nowMs - clock.anchorMs) / 60000) * clock.speed;
}

export function formatTime(minutes: number): string {
  const m = Math.floor(minutes) % (24 * 60);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
