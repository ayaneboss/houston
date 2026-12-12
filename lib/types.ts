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
  options: { label: string; recommended?: boolean }[];
  needs_artist_ok: boolean;
  artist_ok?: boolean;
  security_note?: string;
  message: Message;
  channels: Channel[];
  status: "pending" | "approved";
  detected_at?: string;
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
};

export type Scenario = {
  id: string;
  title: string;
  fictional: boolean;
  start: string;
  end: string;
  lineup: { time: string; artist: string; stage: string; headliner?: boolean; ends?: string }[];
  visitor: {
    name: string;
    origin: string;
    mode: string;
    parking: string;
    gate: string;
    leave_at: string;
    bus_alternative: string;
  };
  exit_waves: { zone: string; label: string; at: string }[];
  events: ScenarioEvent[];
};

export type Broadcast = {
  card_id: string;
  sent_at: string; // scenario time
  channels: Channel[];
  message: Message;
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
  clock: Clock;
  events: Omit<ScenarioEvent, "card">[]; // events that have fired
  cards: SituationCard[];
  broadcasts: Broadcast[];
};

export type Action =
  | { type: "reset"; scenario?: string }
  | { type: "clock/set"; clock: Partial<Clock> }
  | { type: "autopause/set"; on: boolean }
  | { type: "event/fire"; event: ScenarioEvent; nowMs: number; silent?: boolean }
  | { type: "card/approve"; id: string; sent_at: string; nowMs: number };
