"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState } from "react";
import { SOCIAL_DRAFTS, draftFiles } from "@/lib/graphics/social";
import type { Brand } from "@/lib/graphics/templates";
import type { Lang, SituationCard } from "@/lib/types";
import { cardText } from "@/lib/scenarios/ro";
import { InstagramPublish } from "@/components/ops/InstagramPublish";

// Instagram story + post drafts for one card, rendered and downloaded the moment the card
// appears (early warnings included), so posting after "approve" is one tap.

const TXT = {
  ro: {
    title: "Instagram",
    ready: "Pregătite: story și postare",
    inCase: "Pregătite din timp, în caz că devine o întârziere. Nu se postează nimic.",
    preparing: "Se pregătesc…",
    toPost: "Gata de postat",
    share: "Distribuie pe Instagram",
    download: "Descarcă tot",
    open: "Deschide la rezoluție completă",
    format: { story: "Story", post: "Postare 4:5" },
  },
  en: {
    title: "Instagram",
    ready: "Drafted and ready: story and post",
    inCase: "Drafted in case this turns into a delay. Nothing is posted.",
    preparing: "Preparing…",
    toPost: "Ready to post",
    share: "Share to Instagram",
    download: "Download all",
    open: "Open at full size",
    format: { story: "Story", post: "Post 4:5" },
  },
} as const;

// Romanian names of the drafts the cards use (the English ones come from the libraries)
const NAME_RO: Record<string, string> = {
  "artist-delay": "Artistul e pe drum (întârziere)",
  "new-times": "Ore noi de concert",
  traffic: "Trafic blocat pe DN39",
  rain: "Vine ploaia",
  allclear: "Ploaia a trecut",
  onstage: "Acum pe scenă",
  exit: "Ieșirea pe zone",
};

const LANG_SETS: { id: string; langs: Lang[] }[] = [
  { id: "EN+RO", langs: ["en", "ro"] },
  { id: "RO", langs: ["ro"] },
  { id: "EN", langs: ["en"] },
];

export function SocialDrafts({ card, ui = "ro" }: { card: SituationCard; ui?: "ro" | "en" }) {
  const set = SOCIAL_DRAFTS[card.id];
  const [brand, setBrand] = useState<Brand>("bp");
  const [langSet, setLangSet] = useState(0);
  const [files, setFiles] = useState<Record<string, File>>({});
  const t = TXT[ui];
  const list = useMemo(() => draftFiles(card.id, brand, LANG_SETS[langSet].langs), [card.id, brand, langSet]);

  // render and keep every image in memory right away: share needs the files ready at tap time
  useEffect(() => {
    let alive = true;
    for (const f of list)
      fetch(f.url)
        .then((r) => r.blob())
        .then((b) => alive && setFiles((p) => ({ ...p, [f.key]: new File([b], f.name, { type: "image/png" }) })))
        .catch(() => {});
    return () => {
      alive = false;
    };
  }, [list]);

  if (!set) return null;
  const ready = list.filter((f) => files[f.key]);
  const allReady = ready.length === list.length;
  const posted = card.status === "approved" && !set.inCase;
  const label = (f: (typeof list)[number]) => `${t.format[f.format]} · ${f.langs.map((l) => l.toUpperCase()).join("+")}`;

  const downloadAll = () => {
    for (const f of ready) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(files[f.key]);
      a.download = f.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
  };
  const share = async () => {
    const fs = ready.map((f) => files[f.key]);
    if (navigator.canShare?.({ files: fs })) {
      // on phones this opens the share sheet with the images: pick Instagram (story or post)
      await navigator.share({ files: fs, title: cardText(card, ui).title }).catch(() => {});
      return;
    }
    downloadAll();
  };

  return (
    <div className="mt-4 rounded-phi-3 border border-white/50 bg-white/40 p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="rounded-phi-1 bg-ink px-1.5 py-0.5 font-mono text-[10px] font-semibold text-paper">{t.title}</span>
        <span className={`text-sm font-medium ${posted ? "text-[#1f6e4a]" : "text-ink-2"}`}>
          {!allReady ? t.preparing : posted ? t.toPost : set.inCase ? t.inCase : t.ready}
        </span>
        <span className="ml-auto flex gap-1">
          {(["bp", "nibiru"] as const).map((b) => (
            <button
              key={b}
              onClick={() => setBrand(b)}
              className={`rounded-phi-2 px-1.5 py-0.5 font-mono text-[10px] font-semibold ${brand === b ? "bg-ink text-paper" : "text-ink-3 hover:bg-ink/[.06]"}`}
            >
              {b === "bp" ? "BP" : "NIBIRU"}
            </button>
          ))}
          <span className="mx-0.5 w-px bg-ink/10" />
          {LANG_SETS.map((l, i) => (
            <button
              key={l.id}
              onClick={() => setLangSet(i)}
              className={`rounded-phi-2 px-1.5 py-0.5 font-mono text-[10px] font-semibold ${langSet === i ? "bg-ink text-paper" : "text-ink-3 hover:bg-ink/[.06]"}`}
            >
              {l.id}
            </button>
          ))}
        </span>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {list.map((f) => (
          <a key={f.key} href={f.url} target="_blank" rel="noreferrer" title={`${(ui === "ro" && NAME_RO[f.draft]) || f.title} · ${t.open}`} className="shrink-0">
            <img
              src={f.thumb}
              alt={label(f)}
              loading="lazy"
              style={{ height: 120, aspectRatio: `${f.w} / ${f.h}` }}
              className={`w-auto rounded-phi-1 bg-black shadow-[0_.6rem_1.2rem_-.7rem_rgb(20_15_45/.6)] transition ${files[f.key] ? "" : "opacity-50"}`}
            />
            <span className="mt-1 block font-mono text-[9.5px] text-ink-3">{label(f)}</span>
          </a>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        {posted && (
          <button
            disabled={!allReady}
            onClick={share}
            className="rounded-full bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#8134af] px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {t.share}
          </button>
        )}
        <button disabled={!ready.length} onClick={downloadAll} className="rounded-full bg-ink/[.07] px-4 py-1.5 text-sm font-semibold text-ink hover:bg-ink/[.12] disabled:opacity-50">
          {t.download} ({ready.length})
        </button>
      </div>
      <InstagramPublish card={card} brand={brand} langs={LANG_SETS[langSet].langs} ui={ui} />
    </div>
  );
}
