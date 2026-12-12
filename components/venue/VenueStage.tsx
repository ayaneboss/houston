"use client";

import { Anton } from "next/font/google";
import { useSyncExternalStore } from "react";
import { LANGS, type HoustonState, type Lang } from "@/lib/types";
import { useNow } from "@/lib/useNow";
import { readTheme, screenContent, type Announcement, type Source, type Theme } from "./announce";
import { SCENES, occMask, type Screen } from "./scenes";
import "./venue.css";

// Stand-in for Beach, Please!'s heavy condensed display face.
const anton = Anton({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-anton" });

const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener("houston-theme", cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener("houston-theme", cb);
  };
};
/** The look chosen in /ops or /venue, shared across tabs on this device. */
export const useTheme = () => useSyncExternalStore(subscribe, readTheme, () => "bp" as Theme);

const ROTATE_MS = 6000;

/** The stage photo with every LED screen showing what Houston has sent (or a preview of a pending card). */
export function VenueStage({
  s,
  minutes,
  theme,
  sceneId = "ring",
  preview,
}: {
  s: HoustonState;
  minutes: number;
  theme: Theme;
  sceneId?: string;
  preview?: Source | null;
}) {
  const now = useNow(1000);
  const scene = SCENES.find((x) => x.id === sceneId) ?? SCENES[0];
  const content = screenContent(s, minutes, preview);
  const step = Math.floor(now / ROTATE_MS);

  return (
    <div className={`v-stage th-${theme} ${anton.variable}`} style={{ aspectRatio: `${scene.w} / ${scene.h}` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={scene.image} alt="Main stage at night with its LED screens" />
      {scene.screens.map((sc, i) => {
        const lang = LANGS[(LANGS.indexOf(sc.lang) + step) % LANGS.length];
        return (
          <ScreenView
            key={`${sc.id}-${content.key}`}
            screen={sc}
            index={i}
            theme={theme}
            a={content.kind === "idle" ? null : content.byLang(lang)}
            lang={lang}
          />
        );
      })}
    </div>
  );
}

function ScreenView({ screen: sc, index, theme, a, lang }: { screen: Screen; index: number; theme: Theme; a: Announcement | null; lang: Lang }) {
  const [l, t, w, h] = sc.pos;
  const [s0, s1] = sc.safe ?? [0, 100];
  const mask = occMask(sc.occ);
  return (
    <div
      className={`v-screen t-${sc.type} ${a ? "on" : "idle"} ${a?.rain ? "rain" : ""}`}
      style={
        {
          left: `${l}%`,
          top: `${t}%`,
          width: `${w}%`,
          height: `${h}%`,
          maskImage: mask,
          WebkitMaskImage: mask,
          "--i": index,
        } as React.CSSProperties
      }
    >
      <div className="v-safe" style={{ left: `${s0}%`, width: `${s1 - s0}%` }}>
        {a ? <Content type={sc.type} theme={theme} a={a} key={lang} /> : <Idle theme={theme} type={sc.type} />}
      </div>
      {a && <div className="v-flash" />}
    </div>
  );
}

const BRAND: Record<Theme, string> = { houston: "HOUSTON", bp: "BEACH, PLEASE!", nibiru: "NIBIRU" };

function Brand({ theme }: { theme: Theme }) {
  if (theme === "nibiru")
    return (
      <div className="v-brand">
        <i aria-hidden /> NIBIRU
      </div>
    );
  if (theme === "houston")
    return (
      <div className="v-brand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/houston-icon-dark.svg" alt="" /> HOUSTON · LIVE
      </div>
    );
  return <div className="v-brand">BEACH, PLEASE!</div>;
}

const PILL: Record<Theme, string> = {
  houston: "Live update · Houston",
  bp: "Beach, Please! 2027",
  nibiru: "NIBIRU · Costinești",
};

function Rows({ rows }: { rows: Announcement["rows"] }) {
  return (
    <div className="v-rows">
      {rows.map((r) => (
        <div key={r.label + r.time} className="v-row">
          {r.label} {r.time && <span className="v-time">{r.time}</span>}
        </div>
      ))}
    </div>
  );
}

function Content({ type, theme, a }: { type: Screen["type"]; theme: Theme; a: Announcement }) {
  if (type === "ticker" || type === "arch")
    return (
      <div className="v-content">
        <div className="v-short">{a.short}</div>
      </div>
    );

  if (type === "wide")
    return (
      <div className="v-content">
        {a.kicker && <div className="v-kicker">{a.kicker}</div>}
        {a.rows.length > 0 ? (
          <div className="v-line">
            {a.rows.map((r, i) => (
              <span key={i}>
                {i > 0 && <span className="v-sep"> · </span>}
                {r.label} {r.time && <span className="v-time">{r.time}</span>}
              </span>
            ))}
          </div>
        ) : (
          <div className="v-line">{a.head}</div>
        )}
        {!a.kicker && a.sub && <div className="v-sub">{a.sub}</div>}
      </div>
    );

  if (type === "tall")
    return (
      <div className="v-content">
        {a.kicker && <div className="v-kicker">{a.kicker}</div>}
        {a.head && <div className="v-head">{a.head}</div>}
        {a.rows.length > 0 && <Rows rows={a.rows} />}
      </div>
    );

  // circle / main: the full announcement, in the event's poster style
  return (
    <div className="v-content">
      {theme === "nibiru" && (
        <>
          <span className="v-corner l">10 JUL 2027</span>
          <span className="v-corner r">COSTINEȘTI</span>
        </>
      )}
      <Brand theme={theme} />
      {a.kicker && <div className="v-kicker">{a.kicker}</div>}
      {a.head && <div className="v-head">{a.head}</div>}
      {a.rows.length > 0 && <Rows rows={a.rows} />}
      {a.sub && <div className="v-sub">{a.sub}</div>}
      <div className="v-pill">{PILL[theme]}</div>
    </div>
  );
}

function Idle({ theme, type }: { theme: Theme; type: Screen["type"] }) {
  if (type !== "circle" && type !== "main") return null;
  return <div className="v-idle">{BRAND[theme]}</div>;
}
