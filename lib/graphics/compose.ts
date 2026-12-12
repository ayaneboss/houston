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
      message[l] = `${fill(c.head, vars)}. ${fill(c.body, vars)} ${fill(c.action, vars).replace(/\s*→\s*$/, ".")}`.replace(/\s+/g, " ").trim();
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
