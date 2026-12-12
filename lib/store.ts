"use client";

import { useSyncExternalStore } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { initialState, reduce } from "./reducer";
import type { Action, HoustonState } from "./types";

/**
 * Shared live state for /ops, /wall and /phone.
 *
 * - With NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY set: one row in
 *   `houston_state` is the source of truth and Supabase Realtime pushes every change to
 *   every device (the jury's phones).
 * - Without them: BroadcastChannel + localStorage keep tabs of one browser in sync
 *   (offline fallback if venue Wi-Fi dies).
 * Both run the same reducer, so the screens can't disagree.
 */

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Publishable key (sb_publishable_…, Supabase's new name for the anon key); the old anon key also works.
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const TABLE = "houston_state";
/** Each room keeps its own copy on this device, so two rooms open in one browser never mix. */
const keyFor = (room: string) => `houston:state:v4:${room}`;
const ROOM_KEY = "houston:room";
let KEY = keyFor("main");

export type Transport = "supabase" | "tabs";
export type SyncStatus = { transport: Transport; connected: boolean; room: string };

let state: HoustonState | null = null;
let channel: BroadcastChannel | null = null;
let sb: SupabaseClient | null = null;
let status: SyncStatus = { transport: SB_URL && SB_KEY ? "supabase" : "tabs", connected: false, room: "main" };
const listeners = new Set<() => void>();
const SERVER_SNAPSHOT = initialState();
const SERVER_STATUS: SyncStatus = { ...status };

const notify = () => listeners.forEach((l) => l());

/** Fill fields missing from state saved by an older build, so screens never see undefined. */
function normalize(raw: Partial<HoustonState>): HoustonState {
  const base = initialState(raw.scenario);
  return { ...base, ...raw, clock: { ...base.clock, ...raw.clock } } as HoustonState;
}

function accept(incoming: HoustonState | null | undefined) {
  if (!incoming || typeof incoming.version !== "number") return;
  if (state && incoming.version < state.version) return;
  state = normalize(incoming);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
  notify();
}

const validRoom = (r: string | null | undefined): r is string => !!r && /^[a-z0-9-]{1,32}$/i.test(r);
const ROOM_CHARS = "abcdefghjkmnpqrstuvwxyz23456789";
const newRoom = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ROOM_CHARS[b % ROOM_CHARS.length]).join("");

/**
 * Which room this page joins. `?room=` wins. Otherwise the room this device used last.
 * /ops never falls back to the shared "main" room: a visitor gets a private room of their own
 * (and the URL shows it), so nobody can drive someone else's night by accident.
 */
function pickRoom() {
  const url = new URL(window.location.href);
  const asked = url.searchParams.get("room");
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(ROOM_KEY);
  } catch {}
  let room = validRoom(asked) ? asked : null;
  if (!room && url.pathname.startsWith("/ops")) {
    room = validRoom(saved) && saved !== "main" ? saved : newRoom();
    url.searchParams.set("room", room);
    // after this render: the router listens to history changes
    setTimeout(() => window.history.replaceState(window.history.state, "", url));
  }
  room ??= validRoom(saved) ? saved : "main";
  try {
    localStorage.setItem(ROOM_KEY, room);
  } catch {}
  return room;
}

/** A link to another Houston page in the same room. */
export function roomHref(path: string, room: string) {
  return `${path}${path.includes("?") ? "&" : "?"}room=${encodeURIComponent(room)}`;
}

function init() {
  if (state || typeof window === "undefined") return;
  const room = pickRoom();
  KEY = keyFor(room);
  status = { ...status, room };
  try {
    const raw = localStorage.getItem(KEY);
    state = raw ? normalize(JSON.parse(raw)) : initialState();
  } catch {
    state = initialState();
  }

  channel = new BroadcastChannel(`houston:${room}`);
  channel.onmessage = (e: MessageEvent<HoustonState>) => accept(e.data);
  window.addEventListener("storage", (e) => {
    if (e.key === KEY && e.newValue) accept(JSON.parse(e.newValue));
  });

  if (status.transport === "supabase") {
    sb = createClient(SB_URL!, SB_KEY!, { realtime: { params: { eventsPerSecond: 20 } } });
    sb.from(TABLE)
      .select("state")
      .eq("id", room)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.state) accept(data.state as HoustonState);
      });
    sb.channel(`houston-${room}`)
      .on("postgres_changes", { event: "*", schema: "public", table: TABLE, filter: `id=eq.${room}` }, (p) =>
        accept((p.new as { state?: HoustonState }).state),
      )
      .subscribe((s) => {
        status = { ...status, connected: s === "SUBSCRIBED" };
        notify();
      });
  } else {
    status = { ...status, connected: true };
  }
}

const approveHooks = new Set<(cardId: string) => void>();
/** Run something on this device when a card is approved here (e.g. post its Instagram stories). */
export function onLocalApprove(fn: (cardId: string) => void) {
  approveHooks.add(fn);
}

export function dispatch(action: Action) {
  init();
  if (!state) return;
  const next = reduce(state, action);
  if (next === state) return;
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
  channel?.postMessage(state);
  notify();
  // only the device that clicked runs these (remote updates don't come through dispatch)
  if (action.type === "card/approve") for (const fn of approveHooks) fn(action.id);
  if (sb) {
    sb.from(TABLE)
      .upsert({ id: status.room, state: next, updated_at: new Date().toISOString() })
      .then(({ error }) => {
        if (error) console.error("Houston sync failed", error.message);
      });
  }
}

function subscribe(cb: () => void) {
  init();
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useHouston(): HoustonState {
  return useSyncExternalStore(
    subscribe,
    () => {
      init();
      return state ?? SERVER_SNAPSHOT;
    },
    () => SERVER_SNAPSHOT,
  );
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    subscribe,
    () => status,
    () => SERVER_STATUS,
  );
}
