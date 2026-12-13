"use client";

import { useSyncExternalStore } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { initialState, reduce } from "./reducer";
import type { Action, HoustonState } from "./types";

/**
 * Shared live state for /ops, /wall and /phone.
 *
 * - With NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY set: one row per room in
 *   `houston_state` is the source of truth and Supabase Realtime pushes every change to
 *   every device (the jury's phones). Each action is applied to the row's current state and
 *   written only if nobody wrote in between (compare-and-swap on the version); otherwise it is
 *   applied again on top of the newer state. Two operators clicking at once both land.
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
export type SyncStatus = {
  transport: Transport;
  connected: boolean;
  room: string;
  /** actions on this device not yet in the database */
  pending: number;
  /** last write error, cleared once everything is saved */
  error?: string;
};

let state: HoustonState | null = null;
let channel: BroadcastChannel | null = null;
let sb: SupabaseClient | null = null;
let status: SyncStatus = { transport: SB_URL && SB_KEY ? "supabase" : "tabs", connected: false, room: "main", pending: 0 };
/** the room's state as last read from or written to the database */
let server: HoustonState | null = null;
const queue: Action[] = [];
let sending = false;
const listeners = new Set<() => void>();
const SERVER_SNAPSHOT = initialState();
const SERVER_STATUS: SyncStatus = { ...status };

const notify = () => listeners.forEach((l) => l());

/** Fill fields missing from state saved by an older build, so screens never see undefined. */
function normalize(raw: Partial<HoustonState>): HoustonState {
  const base = initialState(raw.scenario);
  return { ...base, ...raw, clock: { ...base.clock, ...raw.clock } } as HoustonState;
}

/** Take a state from elsewhere. `force`: the database is the truth (nothing of ours is in flight). */
function accept(incoming: HoustonState | null | undefined, force = false) {
  if (!incoming || typeof incoming.version !== "number") return;
  if (!force && state && incoming.version < state.version) return;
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
 * The control pages (/ops, /security) never fall back to the shared "main" room: a visitor gets
 * a private room of their own (and the URL shows it), so nobody can drive someone else's night
 * by accident, and opening either one first lands in the same room as the other.
 */
function pickRoom() {
  const url = new URL(window.location.href);
  const asked = url.searchParams.get("room");
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(ROOM_KEY);
  } catch {}
  let room = validRoom(asked) ? asked : null;
  if (!room && /^\/(ops|security)(\/|$)/.test(url.pathname)) {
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
    readRow()
      .then((row) => row && fromServer(row))
      .catch((e) => {
        status = { ...status, error: e instanceof Error ? e.message : String(e) };
        notify();
      });
    sb.channel(`houston-${room}`)
      .on("postgres_changes", { event: "*", schema: "public", table: TABLE, filter: `id=eq.${room}` }, (p) => {
        const row = (p.new as { state?: HoustonState }).state;
        if (row) fromServer(row);
      })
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

// ── Operator name ──────────────────────────────────────────────────────────────
// Every decision records who made it (shown on the card). A name per device, editable in /ops.

const OPERATOR_KEY = "houston:operator";
const OPERATOR_EVENT = "houston-operator";
export function readOperator(): string {
  try {
    let name = localStorage.getItem(OPERATOR_KEY);
    if (!name) {
      name = `Ops ${newRoom().slice(0, 4).toUpperCase()}`;
      localStorage.setItem(OPERATOR_KEY, name);
    }
    return name;
  } catch {
    return "Ops";
  }
}
export function setOperator(name: string) {
  const clean = name.trim().slice(0, 32);
  if (!clean) return;
  try {
    localStorage.setItem(OPERATOR_KEY, clean);
  } catch {}
  window.dispatchEvent(new Event(OPERATOR_EVENT));
}
export function useOperator(): string {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener(OPERATOR_EVENT, cb);
      window.addEventListener("storage", cb);
      return () => {
        window.removeEventListener(OPERATOR_EVENT, cb);
        window.removeEventListener("storage", cb);
      };
    },
    readOperator,
    () => "Ops",
  );
}
const SIGNED = new Set<Action["type"]>(["card/approve", "card/dismiss", "card/add", "card/withdraw", "reset"]);

// ── Writing to the database ────────────────────────────────────────────────────

async function readRow(): Promise<HoustonState | null> {
  if (!sb) return null;
  const { data, error } = await sb.from(TABLE).select("state").eq("id", status.room).maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.state as HoustonState | undefined) ?? null;
}

/** A newer state from the database. While nothing of ours is in flight it simply wins. */
function fromServer(row: HoustonState) {
  if (server && row.version < server.version) return;
  server = normalize(row);
  accept(server, queue.length === 0);
}

type Outcome = "saved" | "retry";

/** Apply one action to the room's row with compare-and-swap; on a conflict, re-read and re-apply. */
async function commit(action: Action): Promise<Outcome> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const base = server ?? (await readRow());
    if (!base) {
      // first write to a new room
      const next = reduce(initialState(), action);
      const { error } = await sb!.from(TABLE).insert({ id: status.room, state: next, updated_at: new Date().toISOString() });
      if (!error) {
        server = next;
        return "saved";
      }
      if (error.code !== "23505") throw new Error(error.message); // not "row already exists"
      server = await readRow();
      continue;
    }
    server ??= normalize(base);
    const next = reduce(server, action);
    if (next === server) return "saved"; // already done by someone else (e.g. both approved)
    const { data, error } = await sb!
      .from(TABLE)
      .update({ state: next, updated_at: new Date().toISOString() })
      .eq("id", status.room)
      .eq("state->>version", String(server.version))
      .select("id");
    if (error) throw new Error(error.message);
    if (data?.length) {
      server = next;
      return "saved";
    }
    server = await readRow(); // someone wrote first: apply ours on top of theirs
  }
  return "retry";
}

async function pump() {
  if (sending || !sb) return;
  sending = true;
  let wait = 500;
  while (queue.length) {
    status = { ...status, pending: queue.length };
    notify();
    try {
      if ((await commit(queue[0])) === "saved") {
        queue.shift();
        wait = 500;
        if (status.error) status = { ...status, error: undefined };
        continue;
      }
      status = { ...status, error: "busy" };
    } catch (e) {
      console.error("Houston sync failed", e);
      status = { ...status, error: e instanceof Error ? e.message : String(e) };
    }
    notify();
    await new Promise((r) => setTimeout(r, wait));
    wait = Math.min(wait * 2, 8000);
  }
  sending = false;
  status = { ...status, pending: 0 };
  // everything is saved: show exactly what the database holds
  if (server) accept(server, true);
  else notify();
}

export function dispatch(action: Action) {
  init();
  if (!state) return;
  const signed = SIGNED.has(action.type) ? ({ ...action, by: readOperator() } as Action) : action;
  const next = reduce(state, signed);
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
    queue.push(signed);
    void pump();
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

/**
 * The room this device is in, and a Realtime channel scoped to it (null without Supabase).
 * For side channels that never touch the database, like the screens' delivery receipts.
 */
export function roomRealtime(name: string, presenceKey: string) {
  init();
  return {
    room: status.room,
    channel: sb ? sb.channel(`${name}-${status.room}`, { config: { presence: { key: presenceKey } } }) : null,
  };
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    subscribe,
    () => status,
    () => SERVER_STATUS,
  );
}
