// Turns what Houston already broadcasts into what each stage screen shows.
// Pure functions of the shared state: no new data, nothing in lib/ changes.
import { formatTime } from "@/lib/reducer";
import { wallContent } from "@/lib/live";
import { getScenario } from "@/lib/scenarios";
import type { HoustonState, Lang, Message } from "@/lib/types";

export type Theme = "houston" | "bp" | "nibiru";
export const THEMES: { id: Theme; label: string }[] = [
  { id: "bp", label: "Beach, Please!" },
  { id: "nibiru", label: "NIBIRU" },
  { id: "houston", label: "Houston" },
];

/** Something that can go on the screens: a sent broadcast or a pending card being previewed. */
export type Source = { card_id: string; wall?: Message; message?: Message };

export type Row = { label: string; time?: string };
export type Announcement = {
  kicker?: string;
  head?: string;
  rows: Row[];
  sub?: string;
  /** a few characters for thin bands: a time, or "☔ 20 MIN" */
  short: string;
  rain: boolean;
};

export type ScreenContent = { kind: "message" | "nownext"; key: string; byLang: (l: Lang) => Announcement } | { kind: "idle"; key: string };

const TIME = /\b\d{1,2}:\d{2}\b/;
const MINUTES = /(\d+)\s*(min|perc|мин)/i;

const NOW = { ro: "ACUM", en: "NOW", bg: "СЕГА", hu: "MOST", de: "JETZT" } as const;
const NEXT = { ro: "URMEAZĂ", en: "NEXT", bg: "СЛЕДВА", hu: "KÖVETKEZIK", de: "DANACH" } as const;
const LATE = { ro: "ÎNTÂRZIE", en: "DELAYED", bg: "ЗАКЪСНЯВА", hu: "KÉSIK", de: "VERSPÄTET" } as const;

function splitRow(part: string): Row {
  const m = part.match(TIME);
  if (!m) return { label: part };
  return { label: part.replace(TIME, "").replace(/[:\s]+$/, "").trim(), time: m[0] };
}

/** "NEW TIMES · ECHO 9 23:00 · NOVA 00:30" → kicker + rows; "Rain in 20 min · Shelter: …" → head + sub. */
export function announce(text: string, rain: boolean): Announcement {
  const parts = text.split(" · ").map((p) => p.trim()).filter(Boolean);
  const time = text.match(TIME)?.[0];
  const mins = text.match(MINUTES);
  const short = rain && mins ? `☔ ${mins[1]} MIN` : (time ?? parts[0] ?? "");

  if (parts.length >= 3) {
    const rows = parts.slice(1).map(splitRow);
    const last = rows.at(-1)!;
    return { kicker: parts[0], rows, short: rain ? short : `${last.label} ${last.time ?? ""}`.trim(), rain };
  }
  if (parts.length === 2) return { head: parts[0], sub: parts[1], rows: [], short, rain };
  const one = parts[0] ?? "";
  const colon = one.indexOf(":");
  if (colon > 0 && !TIME.test(one)) return { kicker: one.slice(0, colon), head: one.slice(colon + 1).trim(), rows: [], short: one.slice(colon + 1).trim(), rain };
  return { head: one, rows: [], short, rain };
}

function isRain(s: HoustonState, cardId: string) {
  const ev = getScenario(s.scenario).events.find((e) => e.card?.id === cardId);
  const card = s.cards.find((c) => c.id === cardId) ?? ev?.card;
  return ev?.type === "weather" && card?.severity === "high";
}

function fromSource(s: HoustonState, src: Source): ScreenContent {
  const rain = isRain(s, src.card_id);
  return {
    kind: "message",
    key: src.card_id,
    byLang: (l) => announce(src.wall?.[l] ?? src.message?.[l]?.split(/(?<=\.)\s/)[0] ?? "", rain),
  };
}

/** What the screens show right now (or would show, when previewing a pending card). */
export function screenContent(s: HoustonState, minutes: number, preview?: Source | null): ScreenContent {
  if (preview) return fromSource(s, preview);
  const w = wallContent(s, minutes);
  if (w.kind === "message") return fromSource(s, w.broadcast);
  if (w.kind === "nownext") {
    const { now, next } = w;
    return {
      kind: "nownext",
      key: `nn-${now?.artist ?? ""}-${next?.artist ?? ""}`,
      byLang: (l) => ({
        kicker: now ? (now.late ? `${NOW[l]} · ${LATE[l]}` : NOW[l]) : NEXT[l],
        head: (now ?? next)?.artist,
        rows: [],
        // a late artist gets "DELAYED" instead of a set time nobody can keep
        sub:
          now && next
            ? `${NEXT[l]} · ${next.artist} ${next.late ? LATE[l] : next.time}`
            : !now && next
              ? next.late
                ? LATE[l]
                : next.time
              : undefined,
        short: formatTime(minutes),
        rain: false,
      }),
    };
  }
  return { kind: "idle", key: "idle" };
}

// The chosen look is shared between /ops and /venue tabs on this device.
const KEY = "houston.venue.theme";
export const readTheme = (): Theme => {
  if (typeof window === "undefined") return "bp";
  const v = window.localStorage.getItem(KEY);
  return v === "houston" || v === "nibiru" || v === "bp" ? v : "bp";
};
export const writeTheme = (t: Theme) => {
  window.localStorage.setItem(KEY, t);
  window.dispatchEvent(new CustomEvent("houston-theme", { detail: t }));
};
