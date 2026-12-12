"use client";

import { useEffect, useState } from "react";
import type { Brand } from "@/lib/graphics/templates";
import { canPost, postStories, setAuto, setChoice, setPublishKey, useIgAccount, useIgPrefs, useIgStatus } from "@/lib/instagram";
import type { Lang, SituationCard } from "@/lib/types";

// The "goes public on approve" row under a card's Instagram drafts: which account is connected,
// auto-post on/off for this device, and what happened to this card's stories.

const TXT = {
  ro: {
    notConnected: "Niciun cont Instagram conectat",
    checking: "Verific contul…",
    auto: "Publică story-urile la aprobare",
    keyPh: "Cheia de publicare",
    save: "Salvează",
    posting: "Se publică story-urile…",
    done: (n: number, u: string, at: string) => `✓ ${n} ${n === 1 ? "story publicat" : "story-uri publicate"} pe @${u} la ${at}`,
    already: "Deja publicat acum câteva clipe",
    postNow: "Publică story-urile acum",
    retry: "Încearcă din nou",
    err: {
      nokey: "Lipsește cheia de publicare pe acest dispozitiv",
      badkey: "Cheie de publicare greșită",
      notoken: "Contul Instagram nu e conectat pe server",
      nopass: "Serverul nu are setată cheia de publicare",
      localhost: "Instagram nu poate lua imaginile de pe localhost: publică de pe site-ul live",
      offline: "Fără conexiune la server",
    } as Record<string, string>,
  },
  en: {
    notConnected: "No Instagram account connected",
    checking: "Checking the account…",
    auto: "Post the stories on approve",
    keyPh: "Publish key",
    save: "Save",
    posting: "Posting the stories…",
    done: (n: number, u: string, at: string) => `✓ ${n} ${n === 1 ? "story" : "stories"} live on @${u} at ${at}`,
    already: "Already posted a moment ago",
    postNow: "Post the stories now",
    retry: "Try again",
    err: {
      nokey: "This device has no publish key",
      badkey: "Wrong publish key",
      notoken: "No Instagram account connected on the server",
      nopass: "The server has no publish key set",
      localhost: "Instagram can't fetch images from localhost: post from the live site",
      offline: "Can't reach the server",
    } as Record<string, string>,
  },
};

export function InstagramPublish({ card, brand, langs, ui }: { card: SituationCard; brand: Brand; langs: Lang[]; ui: "ro" | "en" }) {
  const acct = useIgAccount();
  const prefs = useIgPrefs();
  const st = useIgStatus(card.id);
  const [key, setKey] = useState("");
  const t = TXT[ui];

  useEffect(() => setChoice(card.id, brand, langs), [card.id, brand, langs]);

  if (!canPost(card.id)) return null; // early warnings are never posted
  const on = acct.state === "on";
  const approved = card.status === "approved";

  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-ink/[.07] pt-2 text-[13px]">
      <span className="flex items-center gap-1.5 font-medium">
        <span className={`h-2 w-2 rounded-full ${on ? "bg-gradient-to-br from-[#f58529] to-[#8134af]" : "bg-ink/20"}`} />
        {acct.state === "loading" ? t.checking : on ? `@${acct.username}` : t.notConnected}
      </span>

      {on && (
        <label className="flex cursor-pointer items-center gap-1.5 text-ink-2">
          <input type="checkbox" checked={prefs.auto} onChange={(e) => setAuto(e.target.checked)} className="accent-[#dd2a7b]" />
          {t.auto}
        </label>
      )}

      {on && (prefs.auto || approved) && !prefs.hasKey && (
        <form
          className="flex items-center gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            setPublishKey(key.trim());
            setKey("");
          }}
        >
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder={t.keyPh}
            autoComplete="off"
            className="w-36 rounded-full border border-ink/15 bg-white/70 px-2.5 py-1 text-[12px] outline-none focus:border-ink/40"
          />
          <button className="rounded-full bg-ink/[.07] px-2.5 py-1 text-[12px] font-semibold hover:bg-ink/[.12]">{t.save}</button>
        </form>
      )}

      {st?.state === "posting" && <span className="text-ink-2">{t.posting}</span>}
      {st?.state === "done" && <span className="font-medium text-[#1f6e4a]">{st.posted ? t.done(st.posted, on ? acct.username : "instagram", st.at) : t.already}</span>}
      {st?.state === "error" && <span className="text-[#a82e22]">{t.err[st.code] ?? st.code}</span>}

      {on && approved && prefs.hasKey && st?.state !== "posting" && st?.state !== "done" && (
        <button
          onClick={() => postStories(card.id)}
          className="rounded-full bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#8134af] px-3 py-1 text-[12px] font-semibold text-white"
        >
          {st?.state === "error" ? t.retry : t.postNow}
        </button>
      )}
    </div>
  );
}
