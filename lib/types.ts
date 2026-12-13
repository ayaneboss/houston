// Data shapes from the Houston knowledge base (technical_design.data_shapes).

export const LANGS = ["ro", "en", "bg", "hu", "de"] as const;
export type Lang = (typeof LANGS)[number];
export type Message = Record<Lang, string>;

export type EventType = "flight" | "weather" | "traffic" | "crowd" | "schedule";
export type Channel = "wall" | "push" | "stories" | "bot";

export type SituationCard = {
  id: string;
  severity: "low" | "medium" | "high";
  title: string;
  what_happened: string;
  /**
   * The choices ops has. The recommended one is what Approve sends. "hold" closes the card
   * without a public message (Wait and see, Monitor only…); "compose" opens New announcement,
   * optionally on a library item, and the announcement written there replaces this card.
   */
  options: { label: string; recommended?: boolean; do?: "hold" | "compose"; compose?: { kind: "template" | "statement"; id: string } }[];
  needs_artist_ok: boolean;
  artist_ok?: boolean;
  security_note?: string;
  /** full text for phones, stories and the bot; absent for ops-only cards */
  message?: Message;
  /** short version for the LED wall (a few words) */
  wall?: Message;
  /** scenario minutes the wall keeps showing this before returning to Now/Next */
  wall_ttl_min?: number;
  /** card ids whose wall message this one ends (an all-clear ends the rain warning) */
  supersedes?: string[];
  /** set-time changes that take effect when the card is approved */
  lineup_changes?: { artist: string; time: string }[];
  /** a safety alert (the stop-show pause): pinned in red on phones and buzzes, like evacuation and lightning */
  safety?: boolean;
  /** empty = ops-only card: approving it acknowledges, nothing is broadcast */
  channels: Channel[];
  /** withdrawn: approved, then taken back by ops (the message leaves the wall, phones mark it) */
  status: "pending" | "approved" | "dismissed" | "withdrawn";
  /** operator who approved, closed or withdrew it */
  decided_by?: string;
  /** what ops chose when the card was closed without sending its message */
  decision?: string;
  /** the announcement ops wrote instead of this card */
  replaced_by?: string;
  /** wall-clock ms when the card was approved or dismissed */
  decided_ms?: number;
  detected_at?: string;
  /** wall-clock ms when Houston raised the card (for the time-to-inform clock) */
  detected_ms?: number;
  /** cards made on the night: the library template and fill-ins they came from (also gives their Instagram drafts) */
  source?: { kind: "template" | "statement"; id: string; vars: Record<string, string> };
  /** who raised a card made on the night: ops by hand, or a rule on live data */
  origin?: "ops" | "live";
  /** Romanian dashboard text for cards made on the night */
  ro?: { title: string; what_happened: string; options?: string[]; security_note?: string };
};

export type ScenarioEvent = {
  id: string;
  t: string; // "20:15" scenario time
  day?: number; // optional day offset for multi-day scripts (Carti night)
  type: EventType;
  title: string;
  data?: Record<string, string | number>;
  /** card the rules/AI drafted for this event (pre-generated, cached) */
  card?: Omit<SituationCard, "status">;
  /** this event is the artist team's OK for the given card id */
  confirms?: string;
  /** the script only plays this event if that card was approved (no swap → no "NOVA on stage") */
  requires?: string;
  /** …or only if that card was NOT approved */
  unless?: string;
  /** set on the fired copy when its condition failed: it played, nothing happened */
  skipped?: boolean;
  /** Romanian title, for events raised on the night */
  ro?: string;
};

export type LineupSlot = { time: string; artist: string; stage: string; headliner?: boolean; ends?: string };

export type Scenario = {
  id: string;
  title: string;
  fictional: boolean;
  start: string;
  end: string;
  lineup: LineupSlot[];
  visitor: {
    name: string;
    origin: string;
    mode: string;
    gate: string;
    leave_at: string;
    travel_min: number;
    bus_alternative: string;
  };
  exit_waves: { zone: string; label: string; at: string }[];
  events: ScenarioEvent[];
};

export type Broadcast = {
  card_id: string;
  sent_at: string; // scenario time "HH:MM"
  sent_min: number; // scenario minutes
  channels: Channel[];
  message: Message;
  wall?: Message;
  wall_ttl_min?: number;
  /** wall priority: a high-severity message is not pushed off the wall by a newer, lesser one */
  severity?: SituationCard["severity"];
  supersedes?: string[];
  /** wall-clock ms: card raised, and message out on every channel */
  detected_ms?: number;
  sent_ms?: number;
  sent_by?: string;
  /** taken back by ops: off the wall, marked on phones */
  withdrawn_ms?: number;
};

export type Clock = {
  running: boolean;
  speed: 1 | 10 | 60;
  /** scenario minutes at the moment `anchorMs` was taken (> 1440 = after midnight) */
  anchorMinutes: number;
  /** wall-clock ms when the anchor was set */
  anchorMs: number;
  /** set when the clock stopped itself for a new high-severity card */
  pausedFor?: string;
};

export type HoustonState = {
  version: number;
  scenario: string;
  autoPause: boolean;
  /** demo mode: fast-forward through stretches where nothing happens */
  skipQuiet: boolean;
  /** no skipping before this wall-clock ms, so the room can read what just changed */
  holdUntilMs: number;
  clock: Clock;
  events: Omit<ScenarioEvent, "card">[]; // events that have fired
  cards: SituationCard[];
  broadcasts: Broadcast[];
};

export type Action =
  | { type: "reset"; scenario?: string; by?: string }
  | { type: "clock/set"; clock: Partial<Clock> }
  | { type: "autopause/set"; on: boolean }
  | { type: "skipquiet/set"; on: boolean }
  | { type: "event/fire"; event: ScenarioEvent; nowMs: number; silent?: boolean }
  | { type: "card/approve"; id: string; sent_at: string; sent_min: number; nowMs: number; by?: string }
  /** close a card without a public message: "Wait and see", "Monitor only", or just not needed */
  | { type: "card/dismiss"; id: string; decision?: string; nowMs: number; by?: string }
  /** take back a sent message: it leaves the wall, phones mark it withdrawn, its effects stop */
  | { type: "card/withdraw"; id: string; nowMs: number; by?: string }
  /**
   * A card made on the night (ops from the library, or a live-data rule), with its feed line.
   * `replaces`: ops chose another option on that card and wrote this announcement instead.
   */
  | {
      type: "card/add";
      card: Omit<SituationCard, "status">;
      event?: Omit<ScenarioEvent, "card">;
      nowMs: number;
      replaces?: { id: string; decision: string };
      by?: string;
    };
