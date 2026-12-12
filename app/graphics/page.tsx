"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge, Eyebrow, Logo } from "@/components/ui";
import { Panel } from "@/components/ops/bits";
import { BRANDS, FORMATS, LEVEL_LABEL, TEMPLATES, VAR_LABELS, fill, templateById, type Brand, type Level, type Template } from "@/lib/graphics/templates";
import { LANGS, type Lang } from "@/lib/types";

const LANG_NAME: Record<Lang, string> = { ro: "RO", en: "EN", bg: "BG", hu: "HU", de: "DE" };
const LEVEL_DOT: Record<Level, string> = { info: "bg-ok", advisory: "bg-flare", warning: "bg-[#e08a00]", critical: "bg-alert" };
const LEVEL_TONE: Record<Level, "ok" | "flare" | "alert" | "neutral"> = { info: "ok", advisory: "flare", warning: "flare", critical: "alert" };
const GROUPS = [...new Set(TEMPLATES.map((t) => t.group))];

type Size = { w: number; h: number; round?: boolean };

/** URL of the PNG; `max` shrinks it for previews (the layout scales, so it looks the same). */
function graphicUrl(t: Template, brand: Brand, lang: Lang, size: Size, vars: Record<string, string>, max?: number) {
  const k = max ? Math.min(1, max / Math.max(size.w, size.h)) : 1;
  const q = new URLSearchParams({ t: t.id, brand, lang, w: String(Math.round(size.w * k)), h: String(Math.round(size.h * k)) });
  if (size.round) q.set("round", "1");
  for (const [key, v] of Object.entries(vars)) if (v !== t.vars[key]) q.set(key, v);
  return `/api/graphic?${q}`;
}

export default function Graphics() {
  const [tid, setTid] = useState("rain");
  const [brand, setBrand] = useState<Brand>("bp");
  const [lang, setLang] = useState<Lang>("en");
  const [size, setSize] = useState<Size>({ w: 1920, h: 1080 });
  const [edits, setEdits] = useState<Record<string, Record<string, string>>>({});
  const [copied, setCopied] = useState(false);

  const t = templateById(tid) ?? TEMPLATES[0];
  const vars = useMemo(() => ({ ...t.vars, ...edits[t.id] }), [t, edits]);
  const full = graphicUrl(t, brand, lang, size, vars);
  const preview = graphicUrl(t, brand, lang, size, vars, 1400);
  const c = t.copy[lang];

  const copyLink = async () => {
    await navigator.clipboard.writeText(location.origin + full);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 p-4 sm:p-6">
      <header className="glass flex flex-wrap items-center justify-between gap-4 rounded-phi-5 px-6 py-4">
        <div className="flex items-center gap-4">
          <Link href="/ops" aria-label="Back to mission control">
            <Logo variant="icon" className="h-9" />
          </Link>
          <div>
            <Eyebrow>Houston · Ready-made announcements</Eyebrow>
            <h1 className="font-display text-lg font-semibold tracking-tight">
              Written before anything happens: {TEMPLATES.length} announcements, 5 languages, any screen size
            </h1>
          </div>
        </div>
        <div className="flex gap-1 rounded-full bg-ink/[.05] p-1">
          {BRANDS.map((b) => (
            <button
              key={b.id}
              onClick={() => setBrand(b.id)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${brand === b.id ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"}`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </header>

      <div className="grid items-start gap-4 xl:grid-cols-12">
        {/* library */}
        <Panel title="Library" className="xl:col-span-3">
          <div className="flex flex-col gap-4">
            {GROUPS.map((g) => (
              <div key={g}>
                <p className="mb-1.5 font-mono text-[10.5px] tracking-wider text-ink-3 uppercase">{g}</p>
                <div className="flex flex-col gap-1">
                  {TEMPLATES.filter((x) => x.group === g).map((x) => (
                    <button
                      key={x.id}
                      onClick={() => setTid(x.id)}
                      className={`flex items-center gap-2.5 rounded-phi-3 px-3 py-2 text-left text-sm transition ${
                        x.id === t.id ? "bg-ink text-paper" : "bg-white/40 hover:bg-white/75"
                      }`}
                    >
                      <span className={`h-2 w-2 shrink-0 rounded-full ${LEVEL_DOT[x.level]}`} />
                      <span className="flex-1 font-medium">{x.name}</span>
                      {x.card && (
                        <span className={`font-mono text-[10px] ${x.id === t.id ? "text-paper/60" : "text-ink-3"}`} title="Houston raises a card that uses this">
                          card
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Panel>

        {/* preview */}
        <section className="order-first flex flex-col gap-3 xl:order-none xl:col-span-6">
          <div className="glass flex items-center justify-center rounded-phi-5 p-4">
            <img
              key={preview}
              src={preview}
              alt={`${fill(c.head, vars)}: ${fill(c.body, vars)}`}
              className={`rise max-h-[62vh] w-auto max-w-full shadow-[0_1.5rem_3rem_-1.5rem_rgb(20_15_45/.55)] ${size.round ? "rounded-full" : "rounded-phi-2"}`}
              style={{ aspectRatio: `${size.w} / ${size.h}` }}
            />
          </div>
          <div className="glass flex flex-wrap items-center gap-2 rounded-phi-4 px-4 py-3">
            <div className="flex gap-1 rounded-full bg-ink/[.05] p-1">
              {LANGS.map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={`rounded-full px-3 py-1 font-mono text-xs font-semibold ${lang === l ? "bg-ink text-paper" : "text-ink-2"}`}
                >
                  {LANG_NAME[l]}
                </button>
              ))}
            </div>
            <span className="font-mono text-xs text-ink-3">
              {size.w} × {size.h} px
            </span>
            <div className="ml-auto flex gap-2">
              <button onClick={copyLink} className="rounded-full bg-white/60 px-4 py-1.5 text-sm font-semibold text-ink hover:bg-white/90">
                {copied ? "Link copied" : "Copy screen link"}
              </button>
              <a
                href={full}
                download={`${t.id}-${brand}-${lang}-${size.w}x${size.h}.png`}
                className="rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-paper"
              >
                Download PNG
              </a>
            </div>
          </div>
          <p className="px-2 text-xs text-ink-3">
            Any LED controller, app or bot can load the screen link at its own resolution. Change <code className="font-mono">w</code> and{" "}
            <code className="font-mono">h</code> and the layout adapts: wall, tower, round screen or ribbon.
          </p>
        </section>

        {/* controls */}
        <div className="flex flex-col gap-4 xl:col-span-3">
          <Panel title={t.name} right={<Badge tone={LEVEL_TONE[t.level]}>{LEVEL_LABEL[t.level]}</Badge>}>
            {Object.keys(t.vars).length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {Object.keys(t.vars).map((k) => (
                  <label key={k} className="flex flex-col gap-1">
                    <span className="font-mono text-[10.5px] tracking-wider text-ink-3 uppercase">{VAR_LABELS[k] ?? k}</span>
                    <input
                      value={vars[k]}
                      maxLength={60}
                      onChange={(e) => setEdits((p) => ({ ...p, [t.id]: { ...p[t.id], [k]: e.target.value } }))}
                      className="rounded-phi-2 bg-white/70 px-3 py-1.5 text-sm ring-1 ring-ink/10 outline-none focus:ring-2 focus:ring-signal"
                    />
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-sm text-ink-2">Nothing to fill in: ready to send as it is.</p>
            )}
            <div className="mt-4 space-y-1 border-t border-ink/[.07] pt-3 text-sm">
              <p className="font-semibold">{fill(c.head, vars)}</p>
              <p className="text-ink-2">{fill(c.body, vars)}</p>
            </div>
            {t.card && <p className="mt-3 text-xs text-ink-3">Houston raises a card that uses this one: approving the card fills it in and sends it.</p>}
          </Panel>

          <Panel title="Screen">
            <div className="grid grid-cols-1 gap-1">
              {FORMATS.map((f) => {
                const on = size.w === f.w && size.h === f.h && !!size.round === ("round" in f && f.round);
                return (
                  <button
                    key={f.id}
                    onClick={() => setSize({ w: f.w, h: f.h, round: "round" in f && f.round })}
                    className={`flex items-center justify-between rounded-phi-3 px-3 py-1.5 text-left text-sm transition ${on ? "bg-ink text-paper" : "bg-white/40 hover:bg-white/75"}`}
                  >
                    <span className="font-medium">{f.label}</span>
                    <span className={`font-mono text-[11px] ${on ? "text-paper/60" : "text-ink-3"}`}>
                      {f.w}×{f.h}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex items-center gap-2 text-sm">
              <span className="text-ink-3">Custom</span>
              {(["w", "h"] as const).map((k) => (
                <input
                  key={k}
                  type="number"
                  min={64}
                  max={7680}
                  value={size[k]}
                  onChange={(e) => setSize((p) => ({ ...p, round: false, [k]: Math.max(64, Math.min(7680, Number(e.target.value) || 64)) }))}
                  className="w-20 rounded-phi-2 bg-white/70 px-2 py-1 font-mono text-xs ring-1 ring-ink/10 outline-none focus:ring-2 focus:ring-signal"
                  aria-label={k === "w" ? "Width in pixels" : "Height in pixels"}
                />
              ))}
            </div>
          </Panel>
        </div>
      </div>

      {/* the same message on every screen at once */}
      <Panel title="Every screen at once" right={<span className="font-mono text-xs text-ink-3">{LANG_NAME[lang]} · {BRANDS.find((b) => b.id === brand)?.label}</span>}>
        <div className="flex flex-wrap items-end gap-4">
          {FORMATS.filter((f) => f.id !== "wall4k").map((f) => {
            const sz: Size = { w: f.w, h: f.h, round: "round" in f && f.round };
            const hgt = f.h / f.w > 1 ? 260 : f.w / f.h > 4 ? 46 : 170;
            return (
              <button key={f.id} onClick={() => setSize(sz)} className="group flex flex-col items-start gap-1.5 text-left">
                <img
                  src={graphicUrl(t, brand, lang, sz, vars, 640)}
                  alt=""
                  loading="lazy"
                  style={{ height: hgt, aspectRatio: `${f.w} / ${f.h}` }}
                  className={`w-auto shadow-[0_1rem_2rem_-1rem_rgb(20_15_45/.5)] transition group-hover:-translate-y-0.5 ${sz.round ? "rounded-full" : "rounded-phi-1"}`}
                />
                <span className="font-mono text-[10.5px] text-ink-3">
                  {f.label} · {f.w}×{f.h}
                </span>
              </button>
            );
          })}
        </div>
      </Panel>

      <p className="px-2 text-xs text-ink-3">
        Brand looks follow each festival&apos;s public identity. Free stand-in fonts (Anton, Montserrat, Space Grotesk) are used in place of their licensed
        typefaces. Artists and times are fictional.
      </p>
    </main>
  );
}
