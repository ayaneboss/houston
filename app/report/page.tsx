"use client";

import Link from "next/link";
import { roomHref, useHouston, useSyncStatus } from "@/lib/store";
import { setUiLang, useT, useUiLang, type UiLang } from "@/lib/i18n";
import { FESTIVAL } from "@/lib/festival";
import { Eyebrow, Logo } from "@/components/ui";
import { NightReport } from "@/components/ops/NightReport";

// The night report on its own page: what this room's night looked like, and the crowd model
// with and without Houston. Opens without a room too (then only the model half has numbers).
export default function Report() {
  const s = useHouston();
  const sync = useSyncStatus();
  const t = useT();
  const lang = useUiLang();
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-4 sm:p-8">
      <header className="glass flex flex-wrap items-center justify-between gap-4 rounded-phi-5 px-6 py-4">
        <div className="flex items-center gap-4">
          <Link href="/" aria-label="Houston home">
            <Logo variant="icon" className="h-9" />
          </Link>
          <div>
            <Eyebrow>{t.missionControl}</Eyebrow>
            <h1 className="font-display text-lg font-semibold tracking-tight">{t.report.title}</h1>
            <p className="mt-0.5 text-xs text-ink-3">
              {FESTIVAL.name} · {t.day} · {t.room} <span className="font-mono font-semibold text-ink-2">{sync.room}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex gap-0.5 rounded-full bg-ink/[.05] p-0.5" role="group" aria-label="Language">
            {(["en", "ro"] as UiLang[]).map((l) => (
              <button
                key={l}
                onClick={() => setUiLang(l)}
                className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold uppercase transition ${lang === l ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"}`}
              >
                {l}
              </button>
            ))}
          </div>
          <a href={roomHref("/ops", sync.room)} className="text-sm font-medium text-signal hover:underline">
            ← {t.missionControl.split(" · ")[1] ?? "Dashboard"}
          </a>
        </div>
      </header>
      <section className="glass rounded-phi-5 p-6">
        <NightReport s={s} />
      </section>
    </main>
  );
}
