// Data shapes from the Houston knowledge base (technical_design.data_shapes).

export const LANGS = ["ro", "en", "bg", "hu", "de"] as const;
export type Lang = (typeof LANGS)[number];
export type Message = Record<Lang, string>;

export type EventType = "flight" | "weather" | "traffic" | "crowd" | "schedule";

export type ScenarioEvent = {
  t: string; // "20:15" scenario time
  type: EventType;
  title: string;
  data?: Record<string, string | number>;
};

export type Channel = "wall" | "push" | "stories" | "bot";

export type SituationCard = {
  id: string;
  severity: "low" | "medium" | "high";
  title: string;
  what_happened: string;
  options: { label: string; recommended?: boolean }[];
  needs_artist_ok: boolean;
  message: Message;
  channels: Channel[];
  status: "pending" | "approved";
};

export type Broadcast = {
  card_id: string;
  sent_at: string; // scenario time
  message: Message;
};

export type Clock = {
  running: boolean;
  speed: 1 | 10 | 60;
  /** scenario minutes since midnight at the moment `anchorMs` was taken */
  anchorMinutes: number;
  /** wall-clock ms when the anchor was set */
  anchorMs: number;
};

export type HoustonState = {
  version: number;
  scenario: string;
  clock: Clock;
  events: ScenarioEvent[]; // events that have fired
  cards: SituationCard[];
  broadcasts: Broadcast[];
};

export type Action =
  | { type: "reset" }
  | { type: "clock/set"; clock: Partial<Clock> }
  | { type: "event/fire"; event: ScenarioEvent }
  | { type: "card/add"; card: SituationCard }
  | { type: "card/approve"; id: string; sent_at: string };
