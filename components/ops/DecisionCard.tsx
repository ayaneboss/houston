"use client";

import { useState } from "react";
import { dispatch } from "@/lib/store";
import { LANGS, type Lang, type SituationCard } from "@/lib/types";
import { Badge } from "@/components/ui";
import { fmtDur, useT, useUiLang } from "@/lib/i18n";
import { cardText } from "@/lib/scenarios/ro";
import { SocialDrafts } from "@/components/ops/SocialDrafts";

/** One situation card: what happened, the options, the 5-language message, and the one button. */
export function DecisionCard({ card: c, time, minute, sentAt, told }: { card: SituationCard; time: string; minute: number; sentAt?: string; told?: number }) {
  const t = useT();
  const ui = useUiLang();
  // the message tab follows the dashboard language until someone picks another one
  const [picked, setLang] = useState<Lang | null>(null);
  const lang: Lang = picked ?? (ui === "ro" ? "ro" : "en");
  const text = cardText(c, ui);
  const blocked = c.needs_artist_ok && !c.artist_ok;
  const internal = c.channels.length === 0 || !c.message;
  const done = c.status === "approved";
  const sevTone = c.severity === "high" ? "alert" : c.severity === "medium" ? "flare" : "neutral";

  return (
    <article className={`glass-inset rise rounded-phi-4 p-5 transition ${done ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="font-mono text-xs text-ink-3">{t.detected} {c.detected_at}</span>
          <h3 className="font-display mt-0.5 text-lg leading-snug font-semibold tracking-tight">{text.title}</h3>
        </div>
        <span className="flex shrink-0 flex-wrap justify-end gap-1.5">
          {c.origin === "live" && <Badge tone="signal" pulse>{t.liveData}</Badge>}
          {c.origin === "ops" && <Badge>{t.byOps}</Badge>}
          {internal && <Badge tone="signal">{t.opsOnly}</Badge>}
          {done ? (
            <Badge tone="ok">{internal ? t.done : t.sent}</Badge>
          ) : (
            <Badge tone={sevTone} pulse={c.severity === "high"}>
              {t.severity[c.severity]}
            </Badge>
          )}
        </span>
      </div>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{text.what_happened}</p>

      {c.status === "pending" && (
        <>
          {c.options.length > 0 && <ul className="mt-4 space-y-1.5 text-sm">
            {c.options.map((o, i) => (
              <li
                key={o.label}
                className={`flex items-start gap-2 rounded-phi-3 px-3 py-2 ${
                  o.recommended ? "bg-flare/15 font-medium text-ink ring-1 ring-flare/45" : "text-ink-2"
                }`}
              >
                <span className={o.recommended ? "text-[#b8741f]" : "text-ink-3"}>{o.recommended ? "★" : "·"}</span>
                <span className="flex-1">{text.options[i]}</span>
                {o.recommended && (
                  <span className="shrink-0 text-[11px] font-semibold tracking-wide text-[#8a5512] uppercase">
                    {t.recommended}
                  </span>
                )}
              </li>
            ))}
          </ul>}

          {c.security_note && (
            <p className="mt-3 rounded-phi-3 bg-signal/10 px-3 py-2 text-sm text-[#1f4f78]">
              <span className="mr-1.5 font-semibold">{t.security}</span>
              {text.security_note}
            </p>
          )}

          {c.message && (
            <div className="mt-4 rounded-phi-3 border border-white/50 bg-white/45 p-4">
              <div className="mb-3 flex flex-wrap items-center gap-1">
                {LANGS.map((l) => (
                  <button
                    key={l}
                    onClick={() => setLang(l)}
                    className={`rounded-phi-2 px-2 py-1 font-mono text-[11px] font-medium uppercase transition ${
                      lang === l ? "bg-ink text-paper" : "text-ink-2 hover:bg-ink/[.06]"
                    }`}
                  >
                    {l}
                  </button>
                ))}
                <span className="ml-auto text-xs text-ink-3">→ {c.channels.map((ch) => t.channel[ch]).join(" · ")}</span>
              </div>
              <p className="text-[15px] leading-relaxed text-ink">{c.message[lang]}</p>
              {c.wall && (
                <p className="mt-3 border-t border-ink/[.08] pt-3 text-sm text-ink-2">
                  <span className="mr-2 rounded-phi-1 bg-ink px-1.5 py-0.5 font-mono text-[10px] font-semibold text-flare">
                    {t.wall}
                  </span>
                  {c.wall[lang]}
                </p>
              )}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button
              disabled={blocked}
              onClick={() =>
                dispatch({ type: "card/approve", id: c.id, sent_at: time, sent_min: minute, nowMs: Date.now() })
              }
              className={`rounded-full px-6 py-3 text-base font-semibold transition disabled:cursor-not-allowed disabled:bg-ink/10 disabled:text-ink-3 disabled:shadow-none ${
                internal
                  ? "bg-ink text-paper hover:bg-[#241d4d]"
                  : "bg-flare text-ink shadow-[0_1rem_2rem_-1rem_rgb(232_164_79/.9)] hover:bg-[#eeb162]"
              }`}
            >
              {internal ? t.acknowledge : t.approve}
            </button>
            {c.needs_artist_ok && (
              <span
                className={`inline-flex items-center gap-2 text-sm font-medium ${c.artist_ok ? "text-[#1f6e4a]" : "text-[#8a5512]"}`}
              >
                {!c.artist_ok && <span className="pulse h-2 w-2 rounded-full bg-flare" />}
                {c.artist_ok ? t.artistOk : t.artistWaiting}
              </span>
            )}
          </div>
        </>
      )}
      {done && sentAt && (
        <p className="mt-2 text-sm text-[#1f6e4a]">
          {t.sentTo(sentAt, c.channels.map((ch) => t.channel[ch]).join(", "))}
          {told != null && <span className="font-semibold"> · {t.toldIn(fmtDur(told))}</span>}
        </p>
      )}
      {done && internal && <p className="mt-2 text-sm text-[#245f91]">{t.acknowledged}</p>}
      <SocialDrafts card={c} ui={ui} />
    </article>
  );
}
