"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { dispatch, roomHref, useHouston, useSyncStatus } from "@/lib/store";
import { formatTime, scenarioMinutes } from "@/lib/reducer";
import { setUiLang, STR, useT, useUiLang, type UiLang } from "@/lib/i18n";
import { LANGS, type HoustonState, type Message } from "@/lib/types";
import { Eyebrow, Logo } from "@/components/ui";

// The security console (public/command/index.html, a self-contained app for the security team)
// inside Houston. When the organizer approves a public message there (a redirect, the stop-show
// pause, the exit plan), the console posts it to this page, which sends it as an approved Houston
// message: it reaches the room's LED wall, stage screens and phones like any other.

type FromCommand =
  | { source: "houston-command"; kind: "public"; msg: Partial<Message>; pause: boolean; screens: string[]; by: string; at: string }
  | { source: "houston-command"; kind: "resume"; by: string };

/** Every language filled: the console writes some messages in Romanian and English only. */
const full = (m: Partial<Message>): Message => Object.fromEntries(LANGS.map((l) => [l, m[l] || m.en || m.ro || ""])) as Message;

function send(s: HoustonState, d: Extract<FromCommand, { kind: "public" }>) {
  const nowMs = Date.now();
  const minute = scenarioMinutes(s.clock, nowMs);
  const time = formatTime(minute);
  const id = `cmd-${nowMs.toString(36)}`;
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
      channels: ["wall", "push"],
      origin: "ops",
      detected_at: time,
    },
    event: { id: `ev-${id}`, t: time, type: "crowd", title: `Security console: ${message.en}`, ro: `Consola de pază: ${message.ro}` },
    nowMs,
  });
  dispatch({ type: "card/approve", id, sent_at: time, sent_min: minute, nowMs });
  return id;
}

export default function Security() {
  const s = useHouston();
  const sync = useSyncStatus();
  const t = useT();
  const lang = useUiLang();
  const state = useRef(s);
  const strings = useRef(t);
  const pauses = useRef<string[]>([]);
  const [last, setLast] = useState<string | null>(null);

  useEffect(() => {
    state.current = s;
    strings.current = t;
  }, [s, t]);

  useEffect(() => {
    const on = (e: MessageEvent<FromCommand>) => {
      if (e.origin !== window.location.origin || e.data?.source !== "houston-command") return;
      const d = e.data;
      const tt = strings.current;
      if (d.kind === "public") {
        const id = send(state.current, d);
        if (d.pause) pauses.current.push(id);
        setLast(tt.securitySent(full(d.msg).en, d.by));
      } else {
        // the show is back on: take the pause message off the screens and phones
        for (const id of pauses.current.splice(0)) dispatch({ type: "card/withdraw", id, nowMs: Date.now() });
        setLast(tt.securityResumed);
      }
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);

  return (
    <main className="flex h-dvh flex-col gap-2 p-2">
      <header className="glass flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-phi-4 px-5 py-2.5">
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
