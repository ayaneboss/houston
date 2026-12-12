"use client";

import { useSyncExternalStore } from "react";
import { initialState, reduce } from "./reducer";
import type { Action, HoustonState } from "./types";

/**
 * Shared live state for /ops, /wall and /phone.
 *
 * Transport today: BroadcastChannel + localStorage, so every tab in one browser stays
 * in sync and a freshly opened tab starts from the current state. This is the plan's
 * "single laptop" fallback. A Supabase Realtime transport slots in behind the same
 * dispatch/subscribe API so that phones in the jury's hands update too.
 */

const KEY = "houston:state:v1";
const CHANNEL = "houston";

let state: HoustonState | null = null;
let channel: BroadcastChannel | null = null;
const listeners = new Set<() => void>();
const SERVER_SNAPSHOT = initialState();

function load(): HoustonState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as HoustonState;
  } catch {}
  return initialState();
}

function init() {
  if (state || typeof window === "undefined") return;
  state = load();
  channel = new BroadcastChannel(CHANNEL);
  channel.onmessage = (e: MessageEvent<HoustonState>) => {
    if (!state || e.data.version >= state.version) {
      state = e.data;
      listeners.forEach((l) => l());
    }
  };
  // Another tab wrote while this one was in the background.
  window.addEventListener("storage", (e) => {
    if (e.key === KEY && e.newValue) {
      state = JSON.parse(e.newValue);
      listeners.forEach((l) => l());
    }
  });
}

export function dispatch(action: Action) {
  init();
  if (!state) return;
  const next = reduce(state, action);
  if (next === state) return;
  state = next;
  localStorage.setItem(KEY, JSON.stringify(state));
  channel?.postMessage(state);
  listeners.forEach((l) => l());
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
