"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { composeCard, lineupChanges, sourceName, sourceText, type Source } from "@/lib/graphics/compose";
import { getScenario } from "@/lib/scenarios";
import { GROUP_RO, LIB_NAME_RO, VAR_LABEL_RO } from "@/lib/graphics/names-ro";
import { STATEMENTS, STATEMENT_VAR_LABELS } from "@/lib/graphics/statements";
import { TEMPLATES, VAR_LABELS } from "@/lib/graphics/templates";
import { STR, useT, useUiLang } from "@/lib/i18n";
import { dispatch, useHouston } from "@/lib/store";
import type { Channel, EventType } from "@/lib/types";

// "What if something happens that isn't in the script?" Ops picks any announcement from the
// library, fills in the blanks, and Houston turns it into a normal card: 5 languages, LED wall
// line, Instagram drafts. It goes out only when someone approves it, like every other card.

type Item = { kind: Source["kind"]; id: string; name: string; group: string; vars: Record<string, string> };
const ITEMS: Item[] = [
  ...TEMPLATES.map((t) => ({ kind: "template" as const, id: t.id, name: t.name, group: t.group as string, vars: t.vars })),
  ...STATEMENTS.map((s) => ({ kind: "statement" as const, id: s.id, name: s.name, group: "Artist news", vars: s.vars })),
];
const GROUPS = [...new Set(ITEMS.map((i) => i.group))];
const FEED_TYPE: Record<string, EventType> = {
  Weather: "weather",
  Show: "schedule",
  "Crowd & safety": "crowd",
  "Getting here & home": "traffic",
  "Artist news": "schedule",
};
const CHANNELS: Channel[] = ["wall", "push", "stories", "bot"];
/** Library items an all-clear ends on the wall. */
const WEATHER_ITEMS = new Set(["rain", "lightning", "wind", "heat", "show-paused"]);

/** Opened from a card's alternative: what it replaces, and the library item to start from. */
export type ComposeContext = {
  /** an alternative on a pending card: the announcement replaces it */
  replaces?: { id: string; decision: string };
  heading: string;
  what: { title: string; option: string };
  /** a correction of a withdrawn card (its English title) */
  correction?: string;
  preset?: { kind: Source["kind"]; id: string };
  /** fill-ins to start from (a correction starts from what was sent) */
  vars?: Record<string, string>;
};
const OPEN_EVENT = "houston:compose";
export function openComposer(ctx: ComposeContext) {
  window.dispatchEvent(new CustomEvent<ComposeContext>(OPEN_EVENT, { detail: ctx }));
}

export function NewAnnouncementButton({ time }: { time: string }) {
  const [open, setOpen] = useState(false);
  const [ctx, setCtx] = useState<ComposeContext | null>(null);
  const t = useT();
  useEffect(() => {
    const onOpen = (e: Event) => {
      setCtx((e as CustomEvent<ComposeContext>).detail);
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);
  return (
    <>
      <button
        onClick={() => {
          setCtx(null);
          setOpen(true);
        }}
        className="rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-paper transition hover:bg-[#241d4d]"
      >
        {t.newAnn}
      </button>
      {/* on <body>: the glass panels' backdrop blur would trap a fixed overlay inside them */}
      {open && createPortal(<Composer key={ctx ? `${ctx.replaces?.id ?? ""}${ctx.correction ?? ""}` : "new"} time={time} ctx={ctx} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function Composer({ time, ctx, onClose }: { time: string; ctx: ComposeContext | null; onClose: () => void }) {
  const t = useT();
  const ui = useUiLang();
  const s = useHouston();
  const start = ctx?.preset ? (ITEMS.find((i) => i.kind === ctx.preset!.kind && i.id === ctx.preset!.id) ?? null) : null;
  const [item, setItem] = useState<Item | null>(start);
  const startVars = start ? { ...start.vars, ...(ctx?.vars ?? {}) } : {};
  const [vars, setVars] = useState<Record<string, string>>(startVars);
  const [shown, setShown] = useState<Record<string, string>>(startVars); // preview lags typing a little
  const [channels, setChannels] = useState<Channel[]>(CHANNELS);

  useEffect(() => {
    const id = setTimeout(() => setShown(vars), 350);
    return () => clearTimeout(id);
  }, [vars]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const src = useMemo<Source | null>(() => (item ? { kind: item.kind, id: item.id, vars } : null), [item, vars]);
  const text = useMemo(() => (src ? sourceText(src) : null), [src]);
  const mainStage = useMemo(() => getScenario(s.scenario).lineup.map((l) => l.artist), [s.scenario]);
  const moves = useMemo(() => (src ? lineupChanges(src, mainStage) : []), [src, mainStage]);
  const lang = ui === "ro" ? "ro" : "en";
  const preview = useMemo(() => {
    if (!item) return "";
    const q = new URLSearchParams({ brand: "bp", w: "960", h: "540", ...shown });
    if (item.kind === "template") {
      q.set("t", item.id);
      q.set("lang", lang);
    } else {
      q.set("st", item.id);
      q.set("langs", lang);
    }
    return `/api/graphic?${q}`;
  }, [item, shown, lang]);

  const pick = (i: Item) => {
    setItem(i);
    setVars({ ...i.vars });
    setShown({ ...i.vars });
  };
  const label = (k: string) =>
    ui === "ro" ? (VAR_LABEL_RO[k] ?? k) : ((item?.kind === "statement" ? STATEMENT_VAR_LABELS[k] : VAR_LABELS[k]) ?? k);
  const name = (i: Item) => (ui === "ro" ? (LIB_NAME_RO[i.id] ?? i.name) : i.name);

  const create = () => {
    if (!src || !item || !channels.length) return;
    const id = `ops-${Date.now().toString(36)}`;
    const nm = { en: sourceName(src, "en"), ro: sourceName(src, "ro") };
    const what = ctx?.correction
      ? { en: STR.en.correctionWhat(ctx.correction), ro: STR.ro.correctionWhat(ctx.correction) }
      : ctx?.replaces
        ? { en: STR.en.composedWhat(ctx.what.title, ctx.what.option), ro: STR.ro.composedWhat(ctx.what.title, ctx.what.option) }
        : {
          en: `Written by ops from the library (“${nm.en}”). Check the text in each language, then approve.`,
          ro: `Scris de echipă din bibliotecă („${nm.ro}”). Verifică textul în fiecare limbă, apoi aprobă.`,
        };
    const card = composeCard(src, { id, at: time, channels, origin: "ops", what });
    if (!card) return;
    // A schedule announcement moves the timetable when it's approved, like the scripted swap.
    if (moves.length) card.lineup_changes = moves;
    // An all-clear ends the weather warnings still on the wall.
    if (item.id === "allclear")
      card.supersedes = s.cards
        .filter((c) => c.status === "approved" && (c.id === "c3" || WEATHER_ITEMS.has(c.source?.id ?? "")))
        .map((c) => c.id);
    dispatch({
      type: "card/add",
      card,
      event: { id: `ev-${id}`, t: time, type: FEED_TYPE[item.group] ?? "schedule", title: `Ops drafted: ${card.title}`, ro: `Echipa a pregătit: ${card.ro!.title}` },
      nowMs: Date.now(),
      replaces: ctx?.replaces,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/30 p-4 backdrop-blur-sm sm:p-8" onClick={onClose}>
      <div
        role="dialog"
        aria-label={t.newTitle}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-phi-5 border border-white/70 bg-[#f6f6f8]/[.97] p-5 backdrop-blur-xl shadow-[0_3rem_6rem_-2rem_rgb(20_15_45/.5)] sm:p-6"
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-tight">{t.newTitle}</h2>
            {ctx && <p className="mt-0.5 text-sm text-ink-2">{ctx.heading}</p>}
          </div>
          <button onClick={onClose} aria-label={t.close} className="rounded-full px-3 py-1 text-lg text-ink-2 hover:bg-ink/[.06]">
            ✕
          </button>
        </div>

        <div className="mt-4 grid gap-5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <p className="mb-2 font-mono text-[10.5px] font-medium tracking-[0.2em] text-ink-3 uppercase">{t.pickLibrary}</p>
            <div className="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
              {GROUPS.map((g) => (
                <div key={g}>
                  <p className="mb-1 text-xs font-semibold text-ink-2">{ui === "ro" ? (GROUP_RO[g] ?? g) : g}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {ITEMS.filter((i) => i.group === g).map((i) => (
                      <button
                        key={i.id}
                        onClick={() => pick(i)}
                        className={`rounded-full px-2.5 py-1 text-[13px] transition ${
                          item?.id === i.id ? "bg-ink text-paper" : "bg-white/55 text-ink hover:bg-white/80"
                        }`}
                      >
                        {name(i)}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            {!item || !text ? (
              <p className="rounded-phi-4 bg-white/40 p-6 text-sm text-ink-3">{t.pickHint}</p>
            ) : (
              <>
                {Object.keys(item.vars).length > 0 && (
                  <>
                    <p className="mb-2 font-mono text-[10.5px] font-medium tracking-[0.2em] text-ink-3 uppercase">{t.fillIn}</p>
                    <div className="grid grid-cols-2 gap-2">
                      {Object.keys(item.vars).map((k) => (
                        <label key={k} className="text-xs text-ink-2">
                          {label(k)}
                          <input
                            value={vars[k] ?? ""}
                            maxLength={60}
                            onChange={(e) => setVars((v) => ({ ...v, [k]: e.target.value }))}
                            className="mt-0.5 block w-full rounded-phi-2 border border-ink/15 bg-white/75 px-2 py-1.5 text-sm text-ink outline-none focus:border-ink/40"
                          />
                        </label>
                      ))}
                    </div>
                  </>
                )}

                <p className="mt-4 mb-2 font-mono text-[10.5px] font-medium tracking-[0.2em] text-ink-3 uppercase">{t.preview}</p>
                <img src={preview} alt="" className="aspect-video w-full rounded-phi-3 bg-black object-cover" />
                <p className="mt-3 text-[15px] leading-relaxed text-ink">{text.message[lang]}</p>
                <p className="mt-2 text-sm text-ink-2">
                  <span className="mr-2 rounded-phi-1 bg-ink px-1.5 py-0.5 font-mono text-[10px] font-semibold text-flare">{t.wall}</span>
                  {text.wall[lang]}
                </p>
                <p className="mt-1 text-xs text-ink-3">{t.allLangs}</p>
                {moves.length > 0 && (
                  <p className="mt-2 rounded-phi-2 bg-signal/10 px-2.5 py-1.5 text-sm text-[#1f4f78]">
                    {t.movesTimetable(moves.map((m) => `${m.artist} ${m.time}`).join(" · "))}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="text-sm text-ink-2">{t.sendTo}</span>
                  {CHANNELS.map((c) => (
                    <label key={c} className="flex cursor-pointer items-center gap-1.5 text-sm">
                      <input
                        type="checkbox"
                        checked={channels.includes(c)}
                        onChange={(e) => setChannels((cs) => (e.target.checked ? [...cs, c] : cs.filter((x) => x !== c)))}
                      />
                      {t.channel[c]}
                    </label>
                  ))}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-4">
                  <button
                    onClick={create}
                    disabled={!channels.length}
                    className="rounded-full bg-flare px-6 py-3 text-base font-semibold text-ink shadow-[0_1rem_2rem_-1rem_rgb(232_164_79/.9)] transition hover:bg-[#eeb162] disabled:opacity-50"
                  >
                    {t.create}
                  </button>
                  <span className="max-w-xs text-xs text-ink-3">{t.createHint}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
