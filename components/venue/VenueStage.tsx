"use client";

import { useState, useSyncExternalStore } from "react";
import { LANGS, type HoustonState, type Lang } from "@/lib/types";
import { useNow } from "@/lib/useNow";
import { readTheme, screenContent, type Announcement, type Source, type Theme } from "./announce";
import { SCENES, occMask, type Scene, type Screen } from "./scenes";
import { posterDesign, type PosterDesign } from "./poster-design";
import { Poster } from "./Poster";
import type { Shape } from "@/lib/graphics/render";
import "./venue.css";

/**
 * Layout per screen: the ring is the round post; a strip thinner than 2.6:1 (even when a speaker
 * hides part of it) is a one-line band; anything else takes the post's own layout for its shape.
 */
const shapeFor = (type: Screen["type"], w: number, h: number): Shape | undefined => (type !== "circle" && w / h >= 2.6 ? "band" : undefined);
/** Nominal resolution of the longest side: the layout is computed there, then scaled to the photo. */
const NOMINAL = 1600;

/**
 * The visible part of a screen that is neither the text area nor hidden behind a speaker: on a
 * real stage it would not sit black, so it carries the festival's logo.
 */
function spare(sc: Screen): [number, number] | null {
  if (!sc.safe || !sc.occ) return null;
  const used = [sc.safe, ...sc.occ].sort((p, q) => p[0] - q[0]);
  let x = 0;
  let best: [number, number] | null = null;
  const consider = (a: number, b: number) => {
    if (b - a > (best ? best[1] - best[0] : 8)) best = [a, b];
  };
  for (const [a, b] of used) {
    if (a > x) consider(x, a);
    x = Math.max(x, b);
  }
  if (x < 100) consider(x, 100);
  return best;
}

function nominal(scene: Scene, sc: Screen): [number, number] {
  const [s0, s1] = sc.safe ?? [0, 100];
  const pw = (scene.w * sc.pos[2] * (s1 - s0)) / 10000;
  const ph = (scene.h * sc.pos[3]) / 100;
  const k = NOMINAL / Math.max(pw, ph);
  return [Math.round(pw * k), Math.round(ph * k)];
}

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
  // the festival brands draw each screen as the card's post; Houston's own look stays plain
  const design = theme === "houston" ? null : posterDesign(s, minutes, preview);
  const step = Math.floor(now / ROTATE_MS);
  // the staggered flash is for a new message; a language change is a quick crossfade
  const key = design?.key ?? content.key;
  const [arrived, setArrived] = useState({ key, step });
  if (arrived.key !== key) setArrived({ key, step });
  const fresh = arrived.key !== key || arrived.step === step;

  return (
    <div className={`v-stage th-${theme}`} style={{ aspectRatio: `${scene.w} / ${scene.h}` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={scene.image} alt="Main stage at night with its LED screens" />
      {scene.screens.map((sc, i) => {
        const lang = LANGS[(LANGS.indexOf(sc.lang) + step) % LANGS.length];
        return (
          <ScreenView
            key={`${sc.id}-${key}`}
            fresh={fresh}
            scene={scene}
            screen={sc}
            index={i}
            theme={theme}
            a={content.kind === "idle" ? null : content.byLang(lang)}
            design={sc.type === "arch" ? null : design}
            levelOf={design}
            lang={lang}
          />
        );
      })}
    </div>
  );
}

function ScreenView({
  scene,
  screen: sc,
  index,
  theme,
  a,
  design,
  levelOf,
  lang,
  fresh,
}: {
  fresh: boolean;
  scene: Scene;
  screen: Screen;
  index: number;
  theme: Theme;
  a: Announcement | null;
  design: PosterDesign | null;
  levelOf: PosterDesign | null;
  lang: Lang;
}) {
  const [l, t, w, h] = sc.pos;
  const [nw, nh] = nominal(scene, sc);
  const tile = spare(sc);
  const on = !!a || !!design;
  // the plain screens (the arch) take the colour of the message's level, like the post
  const level = theme === "houston" ? undefined : (design ?? levelOf)?.t.level;
  const [s0, s1] = sc.safe ?? [0, 100];
  const mask = occMask(sc.occ);
  return (
    <div
      className={`v-screen t-${sc.type} ${on ? "on" : "idle"} ${design ? "poster" : ""} ${a?.rain ? "rain" : ""} ${level ? `lv-${level}` : ""}`}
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
        {design && theme !== "houston" ? (
          <div className={`v-content ${fresh ? "" : "v-rot"}`} key={lang}>
            <Poster t={design.t} vars={design.vars} brand={theme} lang={lang} w={nw} h={nh} round={sc.type === "circle"} shape={sc.shape ?? shapeFor(sc.type, nw, nh)} />
          </div>
        ) : a ? (
          <Content type={sc.type} theme={theme} a={a} key={lang} rot={!fresh} />
        ) : (
          <Idle theme={theme} type={sc.type} />
        )}
      </div>
      {on && theme !== "houston" && tile && (
        <div className="v-tile" style={{ left: `${tile[0]}%`, width: `${tile[1] - tile[0]}%` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={theme} src={`/brand/${theme}-logo.svg`} alt="" />
        </div>
      )}
      {on && <div className="v-flash" />}
    </div>
  );
}

const BRAND: Record<Theme, string> = { houston: "HOUSTON", bp: "BEACH, PLEASE!", nibiru: "NIBIRU" };

function Brand({ theme }: { theme: Theme }) {
  if (theme === "nibiru" || theme === "bp")
    return (
      <div className="v-brand logo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/brand/${theme}-logo.svg`} alt={BRAND[theme]} />
      </div>
    );
  if (theme === "houston")
    return (
      <div className="v-brand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/houston-icon-dark.svg" alt="" /> HOUSTON · LIVE
      </div>
    );
  return <div className="v-brand">{BRAND[theme]}</div>;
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

function Content({ type, theme, a, rot }: { type: Screen["type"]; theme: Theme; a: Announcement; rot?: boolean }) {
  const cls = `v-content ${rot ? "v-rot" : ""}`;
  if (type === "ticker" || type === "arch")
    return (
      <div className={cls}>
        <div className="v-short">{a.short}</div>
      </div>
    );

  if (type === "wide")
    return (
      <div className={cls}>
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
      <div className={cls}>
        {a.kicker && <div className="v-kicker">{a.kicker}</div>}
        {a.head && <div className="v-head">{a.head}</div>}
        {a.rows.length > 0 && <Rows rows={a.rows} />}
      </div>
    );

  // circle / main: the full announcement, in the event's poster style
  return (
    <div className={cls}>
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
  if (theme === "houston") return <div className="v-idle">{BRAND[theme]}</div>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={`v-idle-logo ${theme}`} src={`/brand/${theme}-logo.svg`} alt={BRAND[theme]} />;
}
