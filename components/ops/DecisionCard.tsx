"use client";

import { useState } from "react";
import { dispatch } from "@/lib/store";
import { LANGS, type Lang, type SituationCard } from "@/lib/types";
import { Badge } from "@/components/ui";
import { fmtDur, useT, useUiLang, type Str } from "@/lib/i18n";
import { isCritical } from "@/lib/graphics/compose";
import { cardText } from "@/lib/scenarios/ro";
import { SocialDrafts } from "@/components/ops/SocialDrafts";
import { openComposer } from "@/components/ops/NewAnnouncement";
import { Delivered } from "@/components/ops/Delivered";
import { OfflineScripts } from "@/components/ops/OfflineScripts";

const dismiss = (id: string, decision?: string) => dispatch({ type: "card/dismiss", id, decision, nowMs: Date.now() });

/**
 * Send a card. A critical library item (evacuation, lightning) asks the operator to type a word
 * first, so a mis-click can't tell 150,000 people to leave.
 */
export function sendCard(c: SituationCard, time: string, minute: number, t: Str) {
  if (isCritical(c.source)) {
    const typed = window.prompt(t.criticalPrompt(t.criticalWord));
    if (typed?.trim().toUpperCase() !== t.criticalWord) return;
  }
  dispatch({ type: "card/approve", id: c.id, sent_at: time, sent_min: minute, nowMs: Date.now() });
}

const withdraw = (c: SituationCard, t: Str, correct?: { heading: string; what: string }) => {
  if (!window.confirm(t.confirmWithdraw)) return;
  dispatch({ type: "card/withdraw", id: c.id, nowMs: Date.now() });
  if (correct)
    openComposer({ heading: correct.heading, what: { title: c.title, option: "" }, correction: correct.what, preset: c.source && { kind: c.source.kind, id: c.source.id }, vars: c.source?.vars });
};

/**
 * One situation card: what happened, the options, the 5-language message, and the decision.
 * Approve sends the recommended option. Every other option is a real choice: "send nothing"
 * closes the card, "write it" opens New announcement and the text written there replaces it.
 */
export function DecisionCard({
  card: c,
  time,
  minute,
  sentAt,
  told,
  clockWaits,
}: {
  card: SituationCard;
  time: string;
  minute: number;
  sentAt?: string;
  told?: number;
  clockWaits?: boolean;
}) {
  const t = useT();
  const ui = useUiLang();
  // the message tab follows the dashboard language until someone picks another one
  const [picked, setLang] = useState<Lang | null>(null);
  const lang: Lang = picked ?? (ui === "ro" ? "ro" : "en");
  const text = cardText(c, ui);
  const blocked = c.needs_artist_ok && !c.artist_ok;
  const internal = c.channels.length === 0 || !c.message;
  const done = c.status === "approved";
  const closed = c.status === "dismissed";
  const withdrawn = c.status === "withdrawn";
  const optionText = (label?: string) => {
    const i = c.options.findIndex((o) => o.label === label);
    return i >= 0 ? (text.options[i] ?? label) : label;
  };
  const choose = (o: SituationCard["options"][number], i: number) => {
    const label = text.options[i] ?? o.label;
    if (o.do === "compose") {
      openComposer({ replaces: { id: c.id, decision: o.label }, heading: t.insteadOf(text.title, label), what: { title: c.title, option: o.label }, preset: o.compose });
      return;
    }
    if (window.confirm(t.confirmHold(label))) dismiss(c.id, o.label);
  };
  const sevTone = c.severity === "high" ? "alert" : c.severity === "medium" ? "flare" : "neutral";

  return (
    <article className={`glass-inset rise rounded-phi-4 p-5 transition ${done || closed || withdrawn ? "opacity-60" : ""}`}>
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
          ) : closed ? (
            <Badge>{t.dismissed}</Badge>
          ) : withdrawn ? (
            <Badge tone="alert">{t.withdrawn}</Badge>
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
                {!o.recommended && o.do && (
                  <button
                    onClick={() => choose(o, i)}
                    className="shrink-0 rounded-full bg-white/60 px-2.5 py-0.5 text-xs font-semibold text-ink-2 ring-1 ring-ink/10 transition hover:bg-white hover:text-ink"
                  >
                    {o.do === "compose" ? t.composeOption : t.holdOption}
                  </button>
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

          {!!c.lineup_changes?.length && (
            <p className="mt-3 rounded-phi-3 bg-signal/10 px-3 py-2 text-sm text-[#1f4f78]">
              {t.movesTimetable(c.lineup_changes.map((m) => `${m.artist} ${m.time}`).join(" · "))}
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
              <OfflineScripts message={c.message} wall={c.wall} lang={lang} />
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button
              disabled={blocked}
              onClick={() => sendCard(c, time, minute, t)}
              className={`rounded-full px-6 py-3 text-base font-semibold transition disabled:cursor-not-allowed disabled:bg-ink/10 disabled:text-ink-3 disabled:shadow-none ${
                internal
                  ? "bg-ink text-paper hover:bg-[#241d4d]"
                  : "bg-flare text-ink shadow-[0_1rem_2rem_-1rem_rgb(232_164_79/.9)] hover:bg-[#eeb162]"
              }`}
            >
              {internal ? t.acknowledge : t.approve}
            </button>
            <button
              onClick={() => window.confirm(t.confirmDismiss) && dismiss(c.id)}
              className="rounded-full px-3 py-2 text-sm font-medium text-ink-3 transition hover:bg-ink/[.05] hover:text-ink"
            >
              {t.dismiss}
            </button>
            {clockWaits && (
              <span className="inline-flex items-center gap-2 font-mono text-[11px] tracking-wide text-ink-3 uppercase">
                <span className="h-2 w-2 rounded-full bg-ink-3/60" />
                {t.clockWaits}
              </span>
            )}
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
      {(done || withdrawn) && sentAt && (
        <p className="mt-2 text-sm text-[#1f6e4a]">
          {t.sentTo(sentAt, c.channels.map((ch) => t.channel[ch]).join(", "))}
          {told != null && <span className="font-semibold"> · {t.toldIn(fmtDur(told))}</span>}
          {done && c.decided_by && <span className="text-ink-3"> · {t.byWho(c.decided_by)}</span>}
        </p>
      )}
      {done && sentAt && c.channels.some((ch) => ch === "push" || ch === "wall") && <Delivered cardId={c.id} className="mt-1 text-sm" />}
      {done && sentAt && c.message && <OfflineScripts message={c.message} wall={c.wall} lang={lang} />}
      {done && internal && (
        <p className="mt-2 text-sm text-[#245f91]">
          {t.acknowledged}
          {c.decided_by && <span className="text-ink-3"> · {t.byWho(c.decided_by)}</span>}
        </p>
      )}
      {done && !internal && (
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            onClick={() => withdraw(c, t)}
            className="rounded-full px-3 py-1 text-xs font-semibold text-[#a82e22] ring-1 ring-alert/30 transition hover:bg-alert/10"
          >
            {t.withdraw}
          </button>
          <button
            onClick={() => withdraw(c, t, { heading: t.correctionOf(text.title), what: c.title })}
            className="rounded-full px-3 py-1 text-xs font-semibold text-ink-2 ring-1 ring-ink/15 transition hover:bg-white/60"
          >
            {t.correct}
          </button>
        </div>
      )}
      {withdrawn && <p className="mt-2 text-sm font-medium text-[#a82e22]">{t.withdrawnNote(c.decided_by ?? "ops")}</p>}
      {closed && (
        <p className="mt-2 text-sm text-ink-2">
          {c.decision ? t.decided(optionText(c.decision) ?? c.decision) : t.closedNoSend}
          {c.replaced_by && <> {t.replacedBy}</>}
          {c.decided_by && <span className="text-ink-3"> · {t.byWho(c.decided_by)}</span>}
        </p>
      )}
      {!closed && !withdrawn && <SocialDrafts card={c} ui={ui} />}
    </article>
  );
}
