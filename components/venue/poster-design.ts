// Which post design a stage screen shows: the same template, fill-ins and brand as the card's
// Instagram drafts, so the screens, the stories and the posts all look like one campaign.
// Pure functions of the shared state. Null means "no post design for this": the screen falls
// back to the plain branded text (a late artist, the night before the first set, the arch).
import { cardDrafts } from "@/lib/graphics/social";
import { templateById, type Template } from "@/lib/graphics/templates";
import { wallContent } from "@/lib/live";
import type { HoustonState } from "@/lib/types";
import type { Source } from "./announce";

export type PosterDesign = { key: string; t: Template; vars: Record<string, string> };

/** Artist news is a plain statement on Instagram; on a screen it is the "new time" card. */
const STATEMENT_ON_SCREENS: Record<string, (v: Record<string, string>) => { id: string; vars: Record<string, string> }> = {
  "artist-delay": (v) => ({ id: "delay", vars: { artist: v.artist, time: v.time, stage: v.stage ?? "Main Stage" } }),
  "new-times": (v) => ({ id: "delay", vars: { artist: v.artist, time: v.time, stage: "Main Stage" } }),
};

function forCard(s: HoustonState, cardId: string): PosterDesign | null {
  const card = s.cards.find((c) => c.id === cardId);
  if (!card) return null;
  const drafts = cardDrafts(card)?.drafts ?? [];
  const tpl = drafts.find((d) => d.kind === "template");
  if (tpl) {
    const t = templateById(tpl.id);
    return t ? { key: `${cardId}-${t.id}`, t, vars: { ...t.vars, ...tpl.vars } } : null;
  }
  // newest statement first: c2 drafts the delay, then the new times
  for (const d of [...drafts].reverse()) {
    const map = STATEMENT_ON_SCREENS[d.id];
    const t = map && templateById(map(d.vars).id);
    if (t) return { key: `${cardId}-${t.id}`, t, vars: { ...t.vars, ...map(d.vars).vars } };
  }
  return null;
}

/** The post design for what the screens show right now (or the card being previewed). */
export function posterDesign(s: HoustonState, minutes: number, preview?: Source | null): PosterDesign | null {
  if (preview) return forCard(s, preview.card_id);
  const w = wallContent(s, minutes);
  if (w.kind === "message") return forCard(s, w.broadcast.card_id);
  // a late artist has no time to print: the plain line says DELAYED in each language instead
  if (w.kind === "nownext" && w.now && !w.now.late && w.next && !w.next.late) {
    const t = templateById("onstage");
    if (!t) return null;
    const vars = { stage: "Main Stage", artist: w.now.artist, next: w.next.artist, time: w.next.time };
    return { key: `nn-${w.now.artist}-${w.next.artist}`, t, vars };
  }
  return null;
}
