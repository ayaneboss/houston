import { LANGS, type Channel, type Lang, type Message, type SituationCard } from "@/lib/types";
import { statementById } from "./statements";
import { fill, templateById, type Level } from "./templates";
import { LIB_NAME_RO } from "./names-ro";

// Turns a library template (or a plain statement) plus its fill-ins into a Houston card with the
// public message in all 5 languages and a short line for the LED wall. Used by ops ("New
// announcement") and by the live-data rules, so anything they raise goes through the same
// approve → wall, phones, stories, bot, Instagram loop as the scripted cards.

export type Source = NonNullable<SituationCard["source"]>;

const SEVERITY: Record<Level, SituationCard["severity"]> = { critical: "high", warning: "medium", advisory: "medium", info: "low" };

/** Library items that change set times, and which fill-ins hold each artist and their new time. */
const SCHEDULE: Record<string, [artist: string, time: string][]> = {
  "new-times": [
    ["other", "other_time"],
    ["artist", "time"],
  ],
  "artist-delay": [["artist", "time"]],
  delay: [["artist", "time"]],
};

/**
 * The Main Stage set-time changes a schedule announcement makes, so approving it moves the
 * timetable, the wall's Now / Next and the phones like the scripted swap does. Only artists who
 * play the Main Stage tonight, only real times.
 */
export function lineupChanges(src: Pick<Source, "id" | "vars">, mainStage: string[]): { artist: string; time: string }[] {
  if (src.vars.stage && !/main/i.test(src.vars.stage)) return [];
  return (SCHEDULE[src.id] ?? []).flatMap(([a, t]) => {
    const wanted = (src.vars[a] ?? "").trim().toLowerCase();
    const artist = mainStage.find((x) => x.toLowerCase() === wanted);
    const time = (src.vars[t] ?? "").trim();
    return artist && /^([01]?\d|2[0-3]):[0-5]\d$/.test(time) ? [{ artist, time: time.padStart(5, "0") }] : [];
  });
}

/** Library items whose approval asks the operator to type a word first (evacuation, lightning). */
export const isCritical = (src?: Source) => !!src && sourceText(src)?.level === "critical";

export function sourceName(src: Pick<Source, "kind" | "id">, lang: "en" | "ro") {
  const en = (src.kind === "statement" ? statementById(src.id)?.name : templateById(src.id)?.name) ?? src.id;
  return lang === "ro" ? (LIB_NAME_RO[src.id] ?? en) : en;
}

/** The public text of a library item, filled in, per language: full message and wall line. */
export function sourceText(src: Source): { message: Message; wall: Message; level: Level } | null {
  const message = {} as Message;
  const wall = {} as Message;
  if (src.kind === "template") {
    const t = templateById(src.id);
    if (!t) return null;
    const vars = { ...t.vars, ...src.vars };
    for (const l of LANGS) {
      const c = t.copy[l];
      const body = fill(c.body, vars);
      const act = fill(c.action, vars).replace(/\s*→\s*$/, "");
      // the action line only when it adds something ("Walk calmly to Gate C" already says "Gate C")
      const tail = body.toLowerCase().includes(act.toLowerCase()) ? "" : `${act}.`;
      message[l] = `${fill(c.head, vars)}. ${body} ${tail}`.replace(/\s+/g, " ").trim();
      wall[l] = `${fill(c.head, vars)} · ${fill(c.action, vars)}`.toLocaleUpperCase(l);
    }
    return { message, wall, level: t.level };
  }
  const st = statementById(src.id);
  if (!st) return null;
  const vars = { ...st.vars, ...src.vars };
  for (const l of LANGS) {
    const paras = st.copy[l].filter(Boolean);
    message[l] = paras.map((p) => fill(p, vars)).join(st.style === "caps" ? " · " : " ");
    if (st.style === "caps") wall[l] = paras.map((p) => fill(p, vars)).join(" · ").toLocaleUpperCase(l);
    else {
      // the wall gets the short sentence with the facts in it
      const withVars = paras.filter((p) => p.includes("{"));
      const pick = withVars.find((p) => p.length <= 90) ?? [...withVars].sort((a, b) => a.length - b.length)[0] ?? paras[0];
      wall[l] = fill(pick, vars);
    }
  }
  return { message, wall, level: src.id === "artist-cancel" || src.id === "show-paused" ? "warning" : "advisory" };
}

/** A pending card for this library item. `what` says who raised it and why (en + ro). */
export function composeCard(
  src: Source,
  o: { id: string; at: string; channels: Channel[]; origin: "ops" | "live"; what: { en: string; ro: string }; severity?: SituationCard["severity"] },
): Omit<SituationCard, "status"> | null {
  const text = sourceText(src);
  if (!text) return null;
  const title = (l: Lang) => (src.kind === "statement" ? text.wall[l] : text.message[l].split(". ")[0]);
  return {
    id: o.id,
    severity: o.severity ?? SEVERITY[text.level],
    title: title("en"),
    what_happened: o.what.en,
    options: [],
    needs_artist_ok: false,
    message: text.message,
    wall: text.wall,
    channels: o.channels,
    detected_at: o.at,
    source: src,
    origin: o.origin,
    ro: { title: title("ro"), what_happened: o.what.ro },
  };
}
