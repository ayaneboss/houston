"use client";

import { deliveryOf, SCREEN_KINDS, useReach } from "@/lib/reach";
import { fmtDur, useT } from "@/lib/i18n";

/** Arrival times are usually under a second: one decimal below 10 s. */
const fmtLag = (ms: number, locale: string) =>
  ms < 100
    ? `< ${new Intl.NumberFormat(locale, { minimumFractionDigits: 1 }).format(0.1)} s`
    : ms < 10_000 ? `${new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(ms / 1000)} s` : fmtDur(ms);

/** "Reached 3 phones, 1 LED wall, 0.8 s after sending": the open screens that have this message. */
export function Delivered({ cardId, className = "" }: { cardId: string; className?: string }) {
  const t = useT();
  const d = deliveryOf(useReach(), cardId);
  if (d.total === 0) return <p className={`text-ink-3 ${className}`}>{t.reachedNone}</p>;
  const parts = SCREEN_KINDS.filter((k) => d.by[k] > 0)
    .map((k) => t.screenCount[k](d.by[k]))
    .join(", ");
  return (
    <p className={`text-[#1f6e4a] ${className}`}>
      <span className="mr-1.5 inline-block h-1.5 w-1.5 -translate-y-px rounded-full bg-ok align-middle" />
      {t.reached(parts, d.lagMs != null ? fmtLag(d.lagMs, t.locale) : undefined)}
    </p>
  );
}

/** "· 4 online" next to the screen links in the header. */
export function ScreensOnline() {
  const t = useT();
  const r = useReach();
  const n = r.online.phone + r.online.wall + r.online.venue;
  return (
    <span className="inline-flex items-center gap-1.5" title={SCREEN_KINDS.map((k) => t.screenCount[k](r.online[k])).join(" · ")}>
      <span className={`h-1.5 w-1.5 rounded-full ${n ? "pulse bg-ok" : "bg-ink-3/40"}`} />
      {t.online(n)}
    </span>
  );
}
