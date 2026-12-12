"use client";

import Link from "next/link";
import { useState } from "react";
import { dispatch, roomHref, useSyncStatus } from "@/lib/store";
import { wallContent } from "@/lib/live";
import type { HoustonState } from "@/lib/types";
import { Badge } from "@/components/ui";
import { useT, useUiLang } from "@/lib/i18n";
import { cardText } from "@/lib/scenarios/ro";
import { ThemePicker } from "./ThemePicker";
import { VenueStage, useTheme } from "./VenueStage";

/** Ops panel: see what the stage screens show now, preview a pending card on them, and send it. */
export function StageScreens({ s, minutes, time }: { s: HoustonState; minutes: number; time: string }) {
  const theme = useTheme();
  const { room } = useSyncStatus();
  const t = useT();
  const ui = useUiLang();
  const title = (c: (typeof s.cards)[number]) => cardText(c, ui).title;
  const [previewId, setPreviewId] = useState<string | null>(null);

  // The newest pending card that would go on the screens.
  const next = [...s.cards].reverse().find((c) => c.status === "pending" && c.channels.includes("wall") && c.wall);
  const previewing = next && previewId === next.id ? next : null;
  const blocked = !!next && next.needs_artist_ok && !next.artist_ok;
  const live = wallContent(s, minutes);
  const liveTitle =
    live.kind === "message"
      ? (() => {
          const c = s.cards.find((x) => x.id === live.broadcast.card_id);
          return c ? title(c) : undefined;
        })()
      : live.kind === "nownext"
        ? t.nowNext
        : t.idle;

  return (
    <section className="glass rounded-phi-5 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="font-display text-lg font-semibold tracking-tight">{t.stageScreens}</h2>
          {previewing ? <Badge tone="flare">{t.previewBadge}</Badge> : <Badge tone="ok" pulse>{t.live}</Badge>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ThemePicker theme={theme} />
          <Link
            href={roomHref("/venue", room)}
            target="_blank"
            className="glass-inset rounded-full px-3 py-1.5 text-xs font-semibold text-ink-2 transition hover:bg-white/60"
          >
            {t.fullScreen}
          </Link>
        </div>
      </div>

      <div className={`overflow-hidden rounded-phi-4 ring-2 transition ${previewing ? "ring-flare" : "ring-transparent"}`}>
        <VenueStage s={s} minutes={minutes} theme={theme} preview={previewing && { card_id: previewing.id, wall: previewing.wall, message: previewing.message }}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {next ? (
          <>
            <div className="min-w-0 text-sm">
              <span className="text-ink-3">{t.readyForScreens}</span>
              <span className="font-semibold">{title(next)}</span>
              {blocked && <span className="ml-2 text-[#8a5512]">{t.waitingArtist}</span>}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setPreviewId(previewing ? null : next.id)}
                className="glass-inset rounded-full px-4 py-2 text-sm font-medium transition hover:bg-white/60"
              >
                {previewing ? t.backToLive : t.previewOnScreens}
              </button>
              <button
                disabled={blocked}
                onClick={() => {
                  // this button sends a card that isn't on screen in full, so say where it goes first
                  if (!window.confirm(t.confirmScreens(title(next), next.channels.map((ch) => t.channel[ch]).join(", ")))) return;
                  setPreviewId(null);
                  dispatch({ type: "card/approve", id: next.id, sent_at: time, sent_min: Math.floor(minutes), nowMs: Date.now() });
                }}
                className="rounded-full bg-flare px-5 py-2 text-sm font-semibold text-ink transition hover:bg-[#eeb162] disabled:cursor-not-allowed disabled:bg-ink/10 disabled:text-ink-3"
              >
                {t.approve}
              </button>
            </div>
          </>
        ) : (
          <p className="text-sm text-ink-3">
            {t.onScreensNow}
            <span className="font-medium text-ink">{liveTitle}</span>
            {t.onScreensHint}
          </p>
        )}
      </div>
    </section>
  );
}
