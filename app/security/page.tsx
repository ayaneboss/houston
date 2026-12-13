"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { dispatch, roomHref, useHouston, useSyncStatus } from "@/lib/store";
import { formatTime, scenarioMinutes } from "@/lib/reducer";
import { setUiLang, STR, useT, useUiLang, type UiLang } from "@/lib/i18n";
import { PhoneQrButton } from "@/components/ops/StartHere";
import { LANGS, type HoustonState, type Message } from "@/lib/types";
import { Eyebrow, Logo } from "@/components/ui";

// The security console (public/command/index.html, a self-contained app for the security team)
// inside Houston. When the organizer approves a public message there (a redirect, the stop-show
// pause), the console posts it to this page, which sends it as an approved Houston message: it
// reaches the room's LED wall, stage screens and phones like any other. When the message leaves
// the console's own screens (show resumed, undo, reset, expiry) the console says so and this page
// withdraws it. The console always opens fresh at 22:40, so console messages still standing in
// the room when this page opens are left over from an earlier visit: they are withdrawn too.

type FromCommand =
  | { source: "houston-command"; kind: "public"; id: string; msg: Partial<Message>; pause: boolean; screens: string[]; by: string; at: string }
  | { source: "houston-command"; kind: "withdraw"; id: string };

const CONSOLE_ID = /^cmd-[a-z0-9]{1,24}$/;
/** how long after opening this page a console message in the room counts as left over */
const LEFTOVER_MS = 10_000;

/** Every language filled: the console writes some messages in Romanian and English only. */
const full = (m: Partial<Message>): Message => Object.fromEntries(LANGS.map((l) => [l, m[l] || m.en || m.ro || ""])) as Message;

function send(s: HoustonState, d: Extract<FromCommand, { kind: "public" }>) {
  const nowMs = Date.now();
  const minute = scenarioMinutes(s.clock, nowMs);
  const time = formatTime(minute);
  const id = d.id;
  const message = full(d.msg);
  const screens = d.screens.join(", ");
  dispatch({
    type: "card/add",
    card: {
      id,
      severity: d.pause ? "high" : "medium",
      title: d.pause ? STR.en.securityPauseTitle : STR.en.securityCardTitle,
      what_happened: STR.en.securityCardWhat(d.by, screens),
      ro: { title: d.pause ? STR.ro.securityPauseTitle : STR.ro.securityCardTitle, what_happened: STR.ro.securityCardWhat(d.by, screens) },
      options: [],
      needs_artist_ok: false,
      message,
      wall: message,
      wall_ttl_min: d.pause ? 240 : 15,
      // the pause is a safety alert: pinned in red on phones, and they buzz
      safety: d.pause || undefined,
      channels: ["wall", "push"],
      origin: "ops",
      detected_at: time,
    },
    event: { id: `ev-${id}`, t: time, type: "crowd", title: `Security console: ${message.en}`, ro: `Consola de pază: ${message.ro}` },
    nowMs,
  });
  dispatch({ type: "card/approve", id, sent_at: time, sent_min: minute, nowMs });
}

const standing = (s: HoustonState) => s.cards.filter((c) => c.status === "approved" && c.id.startsWith("cmd-"));

export default function Security() {
  const s = useHouston();
  const sync = useSyncStatus();
  const t = useT();
  const lang = useUiLang();
  const state = useRef(s);
  const strings = useRef(t);
  const mine = useRef(new Set<string>());
  const openedAt = useRef(0);
  const [last, setLast] = useState<string | null>(null);

  useEffect(() => {
    openedAt.current = Date.now();
  }, []);

  useEffect(() => {
    state.current = s;
    strings.current = t;
    // left over from an earlier visit (the room's state can arrive a moment after the page)
    if (Date.now() - openedAt.current > LEFTOVER_MS) return;
    for (const c of standing(s)) if (!mine.current.has(c.id)) dispatch({ type: "card/withdraw", id: c.id, nowMs: Date.now() });
  }, [s, t]);

  useEffect(() => {
    const on = (e: MessageEvent<FromCommand>) => {
      if (e.origin !== window.location.origin || e.data?.source !== "houston-command" || !CONSOLE_ID.test(e.data.id)) return;
      const d = e.data;
      const tt = strings.current;
      if (d.kind === "public") {
        mine.current.add(d.id);
        send(state.current, d);
        setLast(tt.securitySent(full(d.msg).en, d.by));
      } else {
        const card = standing(state.current).find((c) => c.id === d.id);
        if (!card) return;
        dispatch({ type: "card/withdraw", id: d.id, nowMs: Date.now() });
        setLast(tt.securityOff(card.message?.en ?? ""));
      }
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);

  return (
    <main className="flex h-dvh flex-col gap-2 p-2">
      <header className="glass relative z-30 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-phi-4 px-5 py-2.5">
        <div className="flex items-center gap-4">
          <Link href="/" aria-label="Houston home">
            <Logo variant="icon" className="h-8" />
          </Link>
          <div>
            <Eyebrow>{t.securityTitle}</Eyebrow>
            <p className="max-w-3xl text-sm text-ink-2">
              {t.securityLead} <span className="text-ink-3">{t.securityRo}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm">
          {last && <span className="max-w-md truncate rounded-full bg-ok/15 px-3 py-1 text-xs font-medium text-[#1d6b45]">{last}</span>}
          <span className="font-mono text-xs text-ink-3">
            {t.room} <span className="font-semibold text-ink-2">{sync.room}</span>
          </span>
          <div className="flex gap-0.5 rounded-full bg-ink/[.05] p-0.5" role="group" aria-label="Language">
            {(["en", "ro"] as UiLang[]).map((l) => (
              <button
                key={l}
                onClick={() => setUiLang(l)}
                className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold uppercase ${lang === l ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"}`}
              >
                {l}
              </button>
            ))}
          </div>
          <PhoneQrButton align="right" />
          <a href={roomHref("/venue", sync.room)} target="_blank" rel="noreferrer" className="font-medium text-signal hover:underline">
            {t.screenVenue}
          </a>
          <a href={roomHref("/ops", sync.room)} className="font-medium text-signal hover:underline">
            ← {t.missionControl.split(" · ")[1] ?? "Dashboard"}
          </a>
        </div>
      </header>
      <iframe src="/command/index.html" title={t.securityTitle} className="min-h-0 w-full flex-1 rounded-phi-4 border-0 bg-white/40" />
    </main>
  );
}
