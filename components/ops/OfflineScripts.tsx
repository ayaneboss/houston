"use client";

import { useState } from "react";
import { useT, useUiLang } from "@/lib/i18n";
import type { Lang, Message } from "@/lib/types";

/** Read out over the PA: an attention call, the message, and the message again. */
const PA: Record<Lang, [intro: string, repeat: string]> = {
  ro: ["Atenție, vă rog.", "Repet:"],
  en: ["Attention, please.", "I repeat:"],
  bg: ["Внимание, моля.", "Повтарям:"],
  hu: ["Figyelem!", "Megismétlem:"],
  de: ["Achtung, bitte.", "Ich wiederhole:"],
};
export const paScript = (message: Message, l: Lang) => `${PA[l][0]} ${message[l]} ${PA[l][1]} ${message[l]}`;

function Copy({ text }: { text: string }) {
  const t = useT();
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={() => {
        void navigator.clipboard?.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      className="shrink-0 rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-semibold text-ink-2 ring-1 ring-ink/10 hover:bg-white"
    >
      {done ? t.copied : t.copy}
    </button>
  );
}

/**
 * The same message for channels that need no phone network: a PA announcement in the card's
 * language and a radio call for the stewards in the team's language. When 150,000 phones jam
 * the cell towers, these still work.
 */
export function OfflineScripts({ message, wall, lang }: { message: Message; wall?: Message; lang: Lang }) {
  const t = useT();
  const ui = useUiLang();
  const pa = paScript(message, lang);
  const radio = t.stewardCall((wall ?? message)[ui]);
  return (
    <details className="mt-3 border-t border-ink/[.08] pt-3 text-sm">
      <summary className="cursor-pointer font-medium text-ink-2 select-none">{t.offlineTitle}</summary>
      <div className="mt-2 space-y-2.5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold tracking-wider text-ink-3 uppercase">
              {t.paLabel} · {lang}
            </span>
            <Copy text={pa} />
          </div>
          <p className="mt-1 leading-relaxed text-ink">{pa}</p>
        </div>
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold tracking-wider text-ink-3 uppercase">{t.radioLabel}</span>
            <Copy text={radio} />
          </div>
          <p className="mt-1 leading-relaxed text-ink">{radio}</p>
        </div>
        <p className="text-xs text-ink-3">{t.offlineNote}</p>
      </div>
    </details>
  );
}
