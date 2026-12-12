// Client side of Instagram publishing: the per-device settings (auto-post on approve, publish key),
// the connected account, and each card's posting status. The token lives only on the server.
import { useSyncExternalStore } from "react";
import { cardDrafts } from "./graphics/social";
import type { Brand } from "./graphics/templates";
import { onLocalApprove } from "./store";
import type { Lang, SituationCard } from "./types";

const AUTO = "houston.ig.auto";
const PASS = "houston.ig.key";

export type IgAccount = { state: "loading" } | { state: "on"; username: string; publish: boolean } | { state: "off"; reason: string };
export type IgStatus = { state: "posting" } | { state: "done"; posted: number; at: string } | { state: "error"; code: string };

let account: IgAccount = { state: "loading" };
let asked = false;
let statuses: Record<string, IgStatus> = {};
let prefs = { auto: false, hasKey: false, read: false };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

function readPrefs() {
  if (!prefs.read && typeof window !== "undefined")
    prefs = { auto: localStorage.getItem(AUTO) === "1", hasKey: !!localStorage.getItem(PASS), read: true };
  return prefs;
}

function loadAccount() {
  if (asked || typeof window === "undefined") return;
  asked = true;
  fetch("/api/instagram")
    .then((r) => r.json())
    .then((j) => (account = j.connected ? { state: "on", username: j.username, publish: j.publish } : { state: "off", reason: j.reason }))
    .catch(() => (account = { state: "off", reason: "offline" }))
    .finally(emit);
}

const SERVER_PREFS = { auto: false, hasKey: false, read: false };
const subscribeAccount = (f: () => void) => {
  loadAccount();
  return subscribe(f);
};
export const useIgAccount = () => useSyncExternalStore(subscribeAccount, () => account, () => account);
export const useIgPrefs = () => useSyncExternalStore(subscribe, readPrefs, () => SERVER_PREFS);
export const useIgStatus = (cardId: string) => useSyncExternalStore(subscribe, () => statuses[cardId], () => undefined);

export function setAuto(on: boolean) {
  localStorage.setItem(AUTO, on ? "1" : "0");
  prefs = { ...readPrefs(), auto: on };
  emit();
}
export function setPublishKey(key: string) {
  if (key) localStorage.setItem(PASS, key);
  else localStorage.removeItem(PASS);
  prefs = { ...readPrefs(), hasKey: !!key };
  emit();
}

// what each card's drafts panel is showing (brand, languages), so approve posts exactly that
type Choice = { brand: Brand; langs: Lang[]; source?: SituationCard["source"]; postable: boolean };
const choices = new Map<string, Choice>();
export function setChoice(card: Pick<SituationCard, "id" | "source">, brand: Brand, langs: Lang[]) {
  choices.set(card.id, { brand, langs, source: card.source, postable: canPost(card) });
}

const setStatus = (cardId: string, s: IgStatus) => {
  statuses = { ...statuses, [cardId]: s };
  emit();
};

export async function postStories(cardId: string) {
  const key = localStorage.getItem(PASS);
  if (!key) return setStatus(cardId, { state: "error", code: "nokey" });
  const c: Choice = choices.get(cardId) ?? { brand: "bp", langs: ["en", "ro"], postable: true };
  setStatus(cardId, { state: "posting" });
  try {
    const r = await fetch("/api/instagram", {
      method: "POST",
      headers: { "content-type": "application/json", "x-houston-key": key },
      body: JSON.stringify({ cardId, brand: c.brand, langs: c.langs.join(","), source: c.source }),
    });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) setPublishKey("");
    if (!r.ok || j.error) return setStatus(cardId, { state: "error", code: j.error ?? `HTTP ${r.status}` });
    const at = new Date().toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" });
    setStatus(cardId, { state: "done", posted: j.posted ?? 0, at });
  } catch {
    setStatus(cardId, { state: "error", code: "offline" });
  }
}

/** Early warnings ("in case") are drafted but never posted. */
export function canPost(card: Pick<SituationCard, "id" | "source">) {
  const set = cardDrafts(card);
  return !!set && !set.inCase;
}

// approve on this device → post its stories, if this device has auto-post on
onLocalApprove((cardId) => {
  if (typeof window !== "undefined" && readPrefs().auto && choices.get(cardId)?.postable) void postStories(cardId);
});
