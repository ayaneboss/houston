import type { Lang, SituationCard } from "@/lib/types";
import { statementById } from "./statements";
import { templateById, type Brand } from "./templates";

// Instagram drafts for each Houston card. They are rendered the moment the card appears,
// including early warnings that are not public yet, so the posts are ready before anyone
// approves anything. Artist news uses the plain statement style; operations use the branded
// templates. (In production a rule maps event types to drafts; the demo scenario is scripted.)

export type Draft = { kind: "statement" | "template"; id: string; vars: Record<string, string> };
export type CardDrafts = { inCase?: boolean; drafts: Draft[] };

export const DRAFT_FORMATS = [
  { id: "story", label: "Story", w: 1080, h: 1920 },
  { id: "post", label: "Post 4:5", w: 1080, h: 1350 },
] as const;

const delay: Draft = { kind: "statement", id: "artist-delay", vars: { artist: "NOVA", from: "Milan", time: "00:30", stage: "Main Stage" } };

export const SOCIAL_DRAFTS: Record<string, CardDrafts> = {
  // 19:15 early warning: the jet hasn't left Milan. Ops-only, but the delay post is already drafted.
  c0: { inCase: true, drafts: [delay] },
  c1: { drafts: [{ kind: "template", id: "traffic", vars: { mins: "35" } }] },
  c2: { drafts: [delay, { kind: "statement", id: "new-times", vars: { other: "ECHO 9", other_time: "23:00", artist: "NOVA", time: "00:30" } }] },
  c3: { drafts: [{ kind: "template", id: "rain", vars: { mins: "20", place: "Arena hall" } }] },
  c3b: { drafts: [{ kind: "template", id: "allclear", vars: {} }] },
  c4: { drafts: [{ kind: "template", id: "onstage", vars: { stage: "Main Stage", artist: "NOVA", next: "LUNA RAY", time: "02:00" } }] },
  c5: { drafts: [{ kind: "template", id: "exit", vars: { gate: "D", time: "05:30" } }] },
};

/** A card's drafts: scripted ones from the map, cards made on the night from their library item. */
export function cardDrafts(card: Pick<SituationCard, "id" | "source">): CardDrafts | undefined {
  if (SOCIAL_DRAFTS[card.id]) return SOCIAL_DRAFTS[card.id];
  if (card.source) return { drafts: [{ kind: card.source.kind, id: card.source.id, vars: card.source.vars }] };
  return undefined;
}

export const draftName = (d: Draft) => (d.kind === "statement" ? statementById(d.id)?.name : templateById(d.id)?.name) ?? d.id;

/** URL of one rendered image. Statements put every language on one image; templates take one language. */
export function draftUrl(d: Draft, brand: Brand, langs: Lang[], size: { w: number; h: number }, max?: number) {
  const k = max ? Math.min(1, max / Math.max(size.w, size.h)) : 1;
  const q = new URLSearchParams({ brand, w: String(Math.round(size.w * k)), h: String(Math.round(size.h * k)) });
  if (d.kind === "statement") {
    q.set("st", d.id);
    q.set("langs", langs.join(","));
  } else {
    q.set("t", d.id);
    q.set("lang", langs[0]);
  }
  for (const [key, v] of Object.entries(d.vars)) q.set(key, v);
  return `/api/graphic?${q}`;
}

export type DraftFile = { key: string; draft: string; format: "story" | "post"; langs: Lang[]; name: string; title: string; label: string; url: string; thumb: string; w: number; h: number };

/** Every image a card's drafts produce: story + post, and per language for branded templates. */
export function draftFiles(cardId: string, brand: Brand, langs: Lang[], set: CardDrafts | undefined = SOCIAL_DRAFTS[cardId]): DraftFile[] {
  if (!set) return [];
  return set.drafts.flatMap((d) => {
    const langSets = d.kind === "statement" ? [langs] : langs.map((l) => [l]);
    return langSets.flatMap((ls) =>
      DRAFT_FORMATS.map((f) => {
        const tag = ls.join("-");
        return {
          key: `${d.id}-${tag}-${f.id}`,
          draft: d.id,
          format: f.id,
          langs: ls,
          name: `${cardId}-${d.id}-${tag}-${f.id}.png`,
          title: draftName(d),
          label: `${f.label} · ${ls.map((l) => l.toUpperCase()).join("+")}`,
          url: draftUrl(d, brand, ls, f),
          thumb: draftUrl(d, brand, ls, f, 480),
          w: f.w,
          h: f.h,
        };
      }),
    );
  });
}
