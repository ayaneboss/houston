/* eslint-disable @next/next/no-img-element */
// Draws one announcement as a Satori tree (next/og), at any width × height, in a festival's identity.
// Satori rules: every element with more than one child needs display:flex; no CSS classes.
import type { ReactNode } from "react";
import type { Lang } from "@/lib/types";
import { fill, type Brand, type IconName, type Level, type Template } from "./templates";
import type { Statement } from "./statements";

export type Logos = { bp: string; nibiru: string };
/** shape: force a layout (stage screens: a thin LED strip is a band even when its visible part is short) */
export type Spec = { t: Template; brand: Brand; lang: Lang; w: number; h: number; vars: Record<string, string>; round?: boolean; shape?: Shape };

// ── brand tokens (see .claude/skills/*-brand/SKILL.md) ──
const BRAND = {
  bp: {
    name: "BEACH, PLEASE!",
    field: "#050505",
    accent: { info: "#00FF00", advisory: "#FFC94D", warning: "#FFC94D", critical: "#FFFFFF" } as Record<Level, string>,
    red: ["#FF453A", "#C4170F"],
    headFont: "Anton",
    headWeight: 400,
    headUpper: true,
    headTrack: 0,
    headLH: 0.9,
    headCw: 0.5,
    textFont: "Montserrat",
    textCw: 0.56,
    kickerTrack: 0.06,
    logoRatio: 384 / 289,
    navy: "#0B1530",
  },
  nibiru: {
    name: "NIBIRU",
    field: "#000000",
    accent: { info: "#FF93D9", advisory: "#FFD268", warning: "#FFD268", critical: "#FFFFFF" } as Record<Level, string>,
    red: ["#F0413B", "#B3122A"],
    headFont: "Space Grotesk",
    headWeight: 700,
    headUpper: false,
    headTrack: -0.035,
    headLH: 0.98,
    headCw: 0.56,
    textFont: "Space Grotesk",
    textCw: 0.53,
    kickerTrack: 0.08,
    logoRatio: 126 / 24,
    navy: "#000",
  },
} as const;

// ── icons: 24×24 strokes ──
function Icon({ name, size, color, bg }: { name: IconName; size: number; color: string; bg?: string }) {
  const s = { stroke: color, strokeWidth: 2.2, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const f = { fill: color, stroke: "none" } as const;
  const paths: Record<IconName, ReactNode> = {
    rain: (
      <>
        <path {...s} d="M7 15.5a4 4 0 1 1 .6-7.95A5.5 5.5 0 0 1 18.2 9a3.3 3.3 0 0 1-.7 6.5z" />
        <path {...s} d="M8 18.5l-1 2.5M12 18.5l-1 2.5M16 18.5l-1 2.5" />
      </>
    ),
    bolt: <path {...f} d="M13.5 2 4.5 13.5h6.5L9.8 22l9.7-12.2H13l.5-7.8z" />,
    sun: (
      <>
        <circle {...s} cx="12" cy="12" r="4.2" />
        <path {...s} d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
      </>
    ),
    wind: <path {...s} d="M3 8.5h10.5a2.8 2.8 0 1 0-2.8-2.8M3 12.5h15a3 3 0 1 1-3 3M3 16.5h7" />,
    check: <path {...s} d="M4.5 12.5l4.8 4.8L19.5 7" />,
    music: (
      <>
        <path {...s} d="M9 18V5.5l11-2v12.5" />
        <circle {...s} cx="6.5" cy="18" r="2.5" />
        <circle {...s} cx="17.5" cy="16" r="2.5" />
      </>
    ),
    clock: (
      <>
        <circle {...s} cx="12" cy="12" r="9" />
        <path {...s} d="M12 7v5.2l3.4 2.2" />
      </>
    ),
    arrow: <path {...s} d="M4 12h15.5M13.5 6l6 6-6 6" />,
    pause: (
      <>
        <rect {...f} x="6" y="4.5" width="4" height="15" rx="1.2" />
        <rect {...f} x="14" y="4.5" width="4" height="15" rx="1.2" />
      </>
    ),
    crowd: (
      <>
        <circle {...s} cx="12" cy="7.5" r="3" />
        <path {...s} d="M6.5 20a5.5 5.5 0 0 1 11 0" />
        <circle {...s} cx="5" cy="9.5" r="2.2" />
        <circle {...s} cx="19" cy="9.5" r="2.2" />
        <path {...s} d="M1.5 18.5a4 4 0 0 1 4.3-3.9M22.5 18.5a4 4 0 0 0-4.3-3.9" />
      </>
    ),
    cross: <path {...f} d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" />,
    exit: (
      <>
        <path {...s} d="M14 3.5h5.5v17H14" />
        <path {...s} d="M3.5 12h11M10 7.5l4.5 4.5-4.5 4.5" />
      </>
    ),
    signal: (
      <>
        <path {...s} d="M4 20v-3M9 20v-6.5M14 20v-10M19 20V4" />
        <path {...s} d="M3 3l18 18" />
      </>
    ),
    gate: (
      <>
        <path {...s} d="M3.5 21V9.5L12 3.5l8.5 6V21" />
        <path {...s} d="M8.5 21v-6.5h7V21M8.5 9.5l7 5M15.5 9.5l-7 5" />
      </>
    ),
    car: (
      <>
        <path {...s} d="M4 16.5v-4l2.2-5h11.6l2.2 5v4z" />
        <path {...s} d="M4 12.5h16" />
        <circle {...f} cx="7.5" cy="18" r="1.8" />
        <circle {...f} cx="16.5" cy="18" r="1.8" />
      </>
    ),
  };
  return (
    <div style={{ display: "flex", width: size, height: size, alignItems: "center", justifyContent: "center", borderRadius: size, ...(bg ? { background: bg } : {}) }}>
      <svg width={bg ? size * 0.58 : size} height={bg ? size * 0.58 : size} viewBox="0 0 24 24">
        {paths[name]}
      </svg>
    </div>
  );
}

const CYRILLIC = /[\u0400-\u04FF]/;

// ── text fitting: Satori wraps for us; we only pick a size that fits the box in ≤ maxLines ──
function linesAt(text: string, size: number, boxW: number, cw: number) {
  const perLine = boxW / (size * cw);
  let lines = 1;
  let cur = 0;
  for (const word of text.split(/\s+/)) {
    const L = [...word].length;
    if (L > perLine) return 99;
    if (cur === 0) cur = L;
    else if (cur + 1 + L <= perLine) cur += 1 + L;
    else {
      lines++;
      cur = L;
    }
  }
  return lines;
}
function fit(text: string, boxW: number, boxH: number, o: { cw: number; lh: number; maxLines: number; max: number; min?: number }) {
  const cyr = CYRILLIC.test(text) ? 1.06 : 1;
  for (let size = o.max; size > (o.min ?? 8); size *= 0.95) {
    const n = linesAt(text, size, boxW, o.cw * cyr);
    if (n <= o.maxLines && n * size * o.lh <= boxH) return Math.floor(size);
  }
  return Math.floor(o.min ?? 8);
}

/** Two lines as even as possible, preferring a break after a colon ("NOW:" / "VORTEX BOYS"). */
function splitTwo(text: string): [string, string] | null {
  const words = text.split(" ");
  if (words.length < 2) return null;
  let best: [string, string] | null = null;
  let score = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    const v = Math.max([...a].length, [...b].length) - (a.endsWith(":") ? 1.5 : 0);
    if (v < score) [best, score] = [[a, b], v];
  }
  return best;
}

export type Shape = "wide" | "band" | "square" | "portrait";
const shapeOf = (w: number, h: number): Shape => {
  const r = w / h;
  return r >= 4 ? "band" : r >= 1.3 ? "wide" : r >= 0.8 ? "square" : "portrait";
};

export function renderGraphic({ t, brand, lang, w, h, vars, round, shape: forced }: Spec, logos: Logos) {
  const B = BRAND[brand];
  const lv = t.level;
  const crit = lv === "critical";
  const acc = B.accent[lv];
  const c = t.copy[lang];
  const kicker = fill(c.kicker, vars);
  const head = fill(c.head, vars);
  const body = fill(c.body, vars);
  const action = fill(c.action, vars);
  const shape = round ? "square" : (forced ?? shapeOf(w, h));
  const s = Math.min(w, h);

  // ── background ──
  const bg = crit
    ? `linear-gradient(160deg, ${B.red[0]} 0%, ${B.red[1]} 100%)`
    : brand === "bp"
      ? `radial-gradient(ellipse 90% 60% at 50% 118%, ${acc}55 0%, ${acc}14 45%, transparent 75%), ${B.field}`
      : `radial-gradient(ellipse 70% 55% at 50% -12%, ${lv === "info" ? "#FF4FD8" : "#FFB13D"}88 0%, transparent 70%), radial-gradient(ellipse 60% 55% at 8% 112%, #7B2FF7aa 0%, transparent 70%), ${B.field}`;

  const headText = B.headUpper ? head.toUpperCase() : head;
  // Anton and Space Grotesk have no Cyrillic: Bulgarian headlines use Montserrat ExtraBold
  const cyr = CYRILLIC.test(headText);
  const headCw = cyr ? (B.headUpper ? 0.74 : 0.62) : B.headCw;
  const headStyle = {
    fontFamily: cyr ? "Montserrat" : B.headFont,
    fontWeight: cyr ? 800 : B.headWeight,
    letterSpacing: cyr ? "-0.01em" : `${B.headTrack}em`,
    lineHeight: B.headLH,
    color: "#fff",
    ...(brand === "bp" && !crit ? { textShadow: `0 0.06em 0 ${B.navy}` } : {}),
  };
  const textStyle = { fontFamily: B.textFont, fontWeight: 500, color: crit ? "#fff" : "rgba(255,255,255,0.8)", lineHeight: 1.25 };

  // logo / brand mark
  const logo = (height: number) =>
    crit ? (
      <div style={{ display: "flex", flexShrink: 0, whiteSpace: "nowrap", fontFamily: B.headFont, fontWeight: B.headWeight, fontSize: height * 0.42, color: "rgba(255,255,255,0.75)", letterSpacing: "0.04em" }}>{B.name}</div>
    ) : (
      <img src={brand === "bp" ? logos.bp : logos.nibiru} width={Math.round(height * B.logoRatio)} height={Math.round(height)} alt="" />
    );

  const kickerEl = (size: number) => (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.45 }}>
      {brand === "bp" && !crit ? (
        <svg width={size * 0.9} height={size * 0.78} viewBox="0 0 100 86">
          <polygon points="0,0 100,0 50,86" fill={acc} />
        </svg>
      ) : (
        <div style={{ display: "flex", width: size * 0.62, height: size * 0.62, borderRadius: size, background: crit ? "#fff" : acc }} />
      )}
      <div style={{ display: "flex", fontFamily: B.textFont, fontWeight: 700, fontSize: size, letterSpacing: `${B.kickerTrack}em`, textTransform: "uppercase", color: crit ? "#fff" : brand === "bp" ? "#fff" : acc }}>
        {kicker}
      </div>
    </div>
  );

  const pill = (size: number, self: "flex-start" | "center" = "flex-start") => (
    <div
      style={{
        display: "flex",
        alignSelf: self,
        alignItems: "center",
        flexShrink: 0,
        whiteSpace: "nowrap",
        fontFamily: B.textFont,
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1,
        padding: `${size * 0.62}px ${size * 1.1}px`,
        borderRadius: 999,
        background: crit ? "#fff" : acc,
        color: crit ? B.red[1] : "#000",
        ...(brand === "bp" && !crit ? { boxShadow: `0 ${size * 0.4}px ${size * 1.2}px -${size * 0.4}px ${acc}aa` } : {}),
      }}
    >
      {action}
    </div>
  );

  // big decorative mark behind / beside the icon
  const mark = (size: number) => {
    if (crit)
      return (
        <div style={{ display: "flex", width: size, height: size, borderRadius: size, border: `${size * 0.035}px solid rgba(255,255,255,0.9)`, alignItems: "center", justifyContent: "center" }}>
          <Icon name={t.icon} size={size * 0.55} color="#fff" />
        </div>
      );
    if (brand === "bp")
      return (
        <div style={{ display: "flex", position: "relative", width: size, height: size * 0.866, justifyContent: "center" }}>
          <div style={{ display: "flex", position: "absolute", left: 0, top: 0 }}>
            <svg width={size} height={size * 0.866} viewBox="0 0 100 86.6">
              <polygon points="0,0 100,0 50,86.6" fill={acc} />
            </svg>
          </div>
          <div style={{ display: "flex", marginTop: size * 0.1 }}>
            <Icon name={t.icon} size={size * 0.34} color="#000" />
          </div>
        </div>
      );
    return (
      <div style={{ display: "flex", position: "relative", width: size, height: size, alignItems: "center", justifyContent: "center" }}>
        <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: size, height: size, borderRadius: size, border: `${Math.max(1, size * 0.008)}px solid ${acc}66` }} />
        <div style={{ display: "flex", position: "absolute", left: size * 0.1, top: size * 0.1, width: size * 0.8, height: size * 0.8, borderRadius: size, border: `${Math.max(1, size * 0.008)}px solid ${acc}99` }} />
        <div style={{ display: "flex", boxShadow: `0 0 ${size * 0.25}px ${acc}88`, borderRadius: size }}>
          <Icon name={t.icon} size={size * 0.6} color="#000" bg={acc} />
        </div>
      </div>
    );
  };

  const topBar = lv === "warning" ? <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: w, height: Math.max(3, s * 0.018), background: acc }} /> : null;
  const root = (children: ReactNode) => (
    <div style={{ display: "flex", position: "relative", width: w, height: h, background: bg, color: "#fff", overflow: "hidden", fontFamily: B.textFont }}>
      {topBar}
      {children}
    </div>
  );

  // ── BAND: ribbons, tickers, stage-side LED strips ──
  if (shape === "band") {
    const P = h * 0.16;
    // a short strip (stage side bars, ~3–4:1) gets a smaller mark and a two-line headline
    const markW = Math.min(h * 0.68, w * 0.11);
    const canTwo = w / h < 5;
    const headMin = h * 0.2;
    const logoH = h * (brand === "bp" ? 0.62 : 0.24);
    // critical: the brand is a small text label (font-size logoH × 0.42)
    const logoW = h >= 90 || crit ? (crit ? [...B.name].length * logoH * 0.42 * 0.62 : logoH * B.logoRatio) : 0;
    const pillSize = h * 0.2;
    const pillW = [...action].length * pillSize * 0.62 + pillSize * 2.4;
    // the headline comes first: the logo goes, then the pill, until it fits at a readable size
    let showLogo = logoW > 0;
    let showPill = true;
    const room = () => w - P * (3 + Number(showLogo) + Number(showPill)) - markW - (showLogo ? logoW : 0) - (showPill ? pillW : 0);
    const lines = canTwo ? splitTwo(headText) : null;
    const oneLine = (text: string, width: number, max: number) => fit(text, width, h, { cw: headCw, lh: 1, maxLines: 1, max, min: headMin });
    // one big line, or two even lines when that reads clearly larger (short strips)
    const headIn = (width: number) => {
      const one = oneLine(headText, width, h * 0.56);
      const two = lines ? Math.min(oneLine(lines[0], width, h * 0.4), oneLine(lines[1], width, h * 0.4)) : 0;
      return two > one * 1.15 ? { size: two, two: true } : { size: one, two: false };
    };
    const cramped = () => room() < w * 0.35 || headIn(room()).size <= headMin;
    // and it should read from the back: below about a third of the strip, the extras give way
    const small = () => {
      const x = headIn(room());
      return x.size < h * (x.two ? 0.26 : 0.34);
    };
    if (cramped() || small()) showLogo = false;
    if (cramped() || small()) showPill = false;
    const { size, two } = headIn(room());
    return root(
      <div style={{ display: "flex", alignItems: "center", width: w, height: h, padding: `0 ${P}px`, gap: P }}>
        {brand === "bp" && !crit ? (
          <svg width={markW} height={markW * 0.866} viewBox="0 0 100 86.6">
            <polygon points="0,0 100,0 50,86.6" fill={acc} />
          </svg>
        ) : (
          <Icon name={t.icon} size={markW} color={crit ? B.red[1] : "#000"} bg={crit ? "#fff" : acc} />
        )}
        <div
          style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, overflow: "hidden", ...headStyle, fontSize: size, lineHeight: two ? B.headLH : 1, whiteSpace: "nowrap" }}
        >
          {two && lines ? lines.map((l) => <div key={l} style={{ display: "flex" }}>{l}</div>) : headText}
        </div>
        {showPill ? pill(pillSize, "center") : null}
        {showLogo ? logo(logoH) : null}
      </div>,
    );
  }

  // ── WIDE: walls ──
  if (shape === "wide") {
    const P = Math.round(h * 0.075);
    const markSize = Math.min(h * 0.62, w * 0.3);
    const colW = w - P * 3 - markSize;
    const logoH = brand === "bp" ? h * 0.2 : h * 0.065;
    const kick = h * 0.042;
    const bodySize = fit(body, colW * 0.92, h * 0.15, { cw: B.textCw, lh: 1.25, maxLines: 2, max: h * 0.05, min: h * 0.028 });
    const headSize = fit(headText, colW, h * 0.44, { cw: headCw, lh: B.headLH, maxLines: 3, max: h * 0.24 });
    return root(
      <div style={{ display: "flex", width: w, height: h, padding: P }}>
        <div style={{ display: "flex", flexDirection: "column", width: colW, height: h - P * 2, justifyContent: "space-between" }}>
          {kickerEl(kick)}
          <div style={{ display: "flex", flexDirection: "column", gap: h * 0.035 }}>
            <div style={{ display: "flex", ...headStyle, fontSize: headSize }}>{headText}</div>
            <div style={{ display: "flex", ...textStyle, fontSize: bodySize, maxWidth: colW * 0.92 }}>{body}</div>
          </div>
          {pill(h * 0.042)}
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, alignItems: "flex-end", justifyContent: "space-between", marginLeft: P }}>
          {logo(logoH)}
          {mark(markSize)}
        </div>
      </div>,
    );
  }

  // ── SQUARE / ROUND / PORTRAIT: stacked ──
  const portrait = shape === "portrait";
  const P = Math.round(round ? s * 0.17 : s * 0.075);
  const innerW = w - P * 2;
  const centered = !!round;
  const markSize = portrait ? w * 0.42 : round ? s * 0.18 : s * 0.24;
  const logoH = (brand === "bp" ? 0.15 : 0.055) * s * (round ? 0.8 : 1);
  const kick = s * (round ? 0.034 : 0.04);
  const headBoxH = portrait ? h * 0.3 : s * (round ? 0.24 : 0.3);
  const headSize = fit(headText, innerW * (round ? 0.92 : 1), headBoxH, { cw: headCw, lh: B.headLH, maxLines: portrait ? 4 : 3, max: s * (portrait ? 0.2 : 0.17) });
  const bodySize = fit(body, innerW * 0.95, s * (round ? 0.12 : 0.17), { cw: B.textCw, lh: 1.25, maxLines: round ? 2 : 3, max: s * 0.048, min: s * 0.026 });
  const align = centered ? "center" : "flex-start";

  return root(
    <div style={{ display: "flex", flexDirection: "column", width: w, height: h, padding: P, alignItems: align, justifyContent: "space-between" }}>
      <div style={{ display: "flex", width: innerW, justifyContent: centered ? "center" : "space-between", alignItems: "flex-start" }}>
        {logo(logoH)}
        {!portrait && !centered ? mark(markSize) : null}
      </div>
      {portrait ? <div style={{ display: "flex", alignSelf: "center" }}>{mark(markSize)}</div> : null}
      <div style={{ display: "flex", flexDirection: "column", gap: s * 0.03, alignItems: align, textAlign: centered ? "center" : "left" }}>
        {kickerEl(kick)}
        <div style={{ display: "flex", ...headStyle, fontSize: headSize, justifyContent: centered ? "center" : "flex-start", textAlign: centered ? "center" : "left" }}>{headText}</div>
        <div style={{ display: "flex", ...textStyle, fontSize: bodySize, justifyContent: centered ? "center" : "flex-start", textAlign: centered ? "center" : "left" }}>{body}</div>
      </div>
      <div style={{ display: "flex", alignSelf: centered ? "center" : "flex-start" }}>{pill(s * (round ? 0.036 : 0.042))}</div>
    </div>,
  );
}

// ── official statements: the festival's plain style (black, centred white type) ──

export type StatementSpec = { st: Statement; brand: Brand; langs: Lang[]; w: number; h: number; vars: Record<string, string> };

/** Small flags drawn inline: one above each language block when a statement is bilingual. */
function Flag({ lang, height }: { lang: Lang; height: number }) {
  const bars = (dir: "v" | "h", colors: string[], vw: number, vh: number) => (
    <svg width={(height * vw) / vh} height={height} viewBox={`0 0 ${vw} ${vh}`}>
      {colors.map((c, i) =>
        dir === "v" ? (
          <rect key={c} x={(i * vw) / colors.length} y={0} width={vw / colors.length + 0.02} height={vh} fill={c} />
        ) : (
          <rect key={c} x={0} y={(i * vh) / colors.length} width={vw} height={vh / colors.length + 0.02} fill={c} />
        ),
      )}
    </svg>
  );
  if (lang === "en")
    return (
      <svg width={height * 2} height={height} viewBox="0 0 60 30">
        <rect x="0" y="0" width="60" height="30" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#FFFFFF" strokeWidth="6" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" strokeWidth="2" />
        <path d="M30,0 V30 M0,15 H60" stroke="#FFFFFF" strokeWidth="10" />
        <path d="M30,0 V30 M0,15 H60" stroke="#C8102E" strokeWidth="6" />
      </svg>
    );
  if (lang === "ro") return bars("v", ["#002B7F", "#FCD116", "#CE1126"], 3, 2);
  if (lang === "bg") return bars("h", ["#FFFFFF", "#00966E", "#D62612"], 5, 3);
  if (lang === "hu") return bars("h", ["#CE2939", "#FFFFFF", "#477050"], 2, 1);
  return bars("h", ["#000000", "#DD0000", "#FFCE00"], 5, 3);
}

export function renderStatement({ st, brand, langs, w, h, vars }: StatementSpec, logos: Logos) {
  const caps = st.style === "caps";
  const multi = langs.length > 1;
  const u = Math.min(w, h * 0.75);
  const maxW = w * (caps ? 0.68 : 0.74);
  const lh = caps ? 1.22 : 1.45;
  const cw = caps ? 0.66 : 0.5;
  const blocks = langs.map((l) => st.copy[l].map((p) => fill(p, vars)).map((p) => (caps ? p.toUpperCase() : p)));
  const flagH = u * 0.05;

  // content box: leave room for the logo at the bottom when there is one
  const boxH = h * (multi ? 0.86 : 0.66);
  const heightAt = (size: number) =>
    blocks.reduce((sum, paras) => {
      const cyr = paras.some((p) => CYRILLIC.test(p)) ? 1.06 : 1;
      const text = paras.reduce((t, p, i) => {
        if (!p) return t + size * lh; // blank line
        const gap = !caps && i > 0 ? size * lh * 0.9 : 0;
        return t + gap + linesAt(p, size, maxW, cw * cyr) * size * lh;
      }, 0);
      return sum + text + (multi ? flagH + size * 1.1 : 0);
    }, 0) +
    (blocks.length - 1) * u * 0.07;
  let size = u * (caps ? 0.05 : 0.034);
  while (size > 10 && heightAt(size) > boxH) size *= 0.95;
  size = Math.floor(size);

  const logoW = u * (brand === "bp" ? 0.15 : 0.3);
  const logoH = brand === "bp" ? logoW * (289 / 384) : logoW * (24 / 126);

  return (
    <div style={{ display: "flex", position: "relative", width: w, height: h, background: "#000000", color: "#FFFFFF", fontFamily: "Arimo" }}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          width: w,
          height: multi ? h : h * 0.82,
          paddingTop: multi ? 0 : h * 0.1,
          gap: u * 0.07,
        }}
      >
        {blocks.map((paras, bi) => (
          <div key={langs[bi]} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            {multi ? (
              <div style={{ display: "flex", marginBottom: size * 1.1 }}>
                <Flag lang={langs[bi]} height={flagH} />
              </div>
            ) : null}
            {paras.map((p, i) =>
              p ? (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    textAlign: "center",
                    textWrap: "balance",
                    width: maxW,
                    fontSize: size,
                    lineHeight: lh,
                    fontWeight: caps ? 700 : 400,
                    marginTop: !caps && i > 0 ? size * lh * 0.9 : 0,
                  }}
                >
                  {p}
                </div>
              ) : (
                <div key={i} style={{ display: "flex", height: size * lh }} />
              ),
            )}
          </div>
        ))}
      </div>
      {multi ? null : (
        <div style={{ display: "flex", position: "absolute", left: (w - logoW) / 2, top: h * 0.885 - logoH / 2 }}>
          <img src={brand === "bp" ? logos.bp : logos.nibiru} width={Math.round(logoW)} height={Math.round(logoH)} alt="" />
        </div>
      )}
    </div>
  );
}
