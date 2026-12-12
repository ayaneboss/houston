"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { roomRealtime } from "./store";
import type { Broadcast } from "./types";

/**
 * Delivery receipts. Every LED wall, stage view and phone page reports which messages it has
 * and how long each took to arrive after ops pressed Approve. With Supabase that goes over
 * Realtime Presence (no database writes; a screen that closes drops out by itself); without it,
 * over a BroadcastChannel between tabs. /ops adds it up per message.
 */

export type ScreenKind = "phone" | "wall" | "venue";
export const SCREEN_KINDS: ScreenKind[] = ["phone", "wall", "venue"];

export type Report = {
  kind: ScreenKind;
  id: string;
  /** card_id → ms from "sent" to on this screen; null when it was out before the screen opened */
  seen: Record<string, number | null>;
};

const CHANNEL = "houston-reach";
const KEEP = 12; // newest messages a screen reports
const BEAT_MS = 3000; // tab fallback: heartbeat
const STALE_MS = 9000; // tab fallback: a screen that stopped reporting is gone
const rid = () => Math.random().toString(36).slice(2, 10);

/** Phones get push messages; walls and stage views get wall messages. */
const wants = (kind: ScreenKind, b: Broadcast) => (kind === "phone" ? b.channels.includes("push") : b.channels.includes("wall"));

// ── screens: report ──────────────────────────────────────────────────────────

type Me = { id: string; opened: number; seen: Record<string, number | null>; send: (r: Report) => void };

export function useReachReport(kind: ScreenKind, broadcasts: Broadcast[]) {
  const me = useRef<Me | null>(null);

  useEffect(() => {
    const id = `${kind}-${rid()}`;
    const { room, channel } = roomRealtime(CHANNEL, id);
    let last: Report = { kind, id, seen: {} };
    let send: (r: Report) => void;
    let stop: () => void;
    if (channel) {
      let joined = false;
      channel.subscribe((st) => {
        joined = st === "SUBSCRIBED";
        if (joined) void channel.track(last);
      });
      send = (r) => {
        last = r;
        if (joined) void channel.track(r);
      };
      stop = () => void channel.unsubscribe();
    } else {
      const bc = new BroadcastChannel(`${CHANNEL}:${room}`);
      const beat = setInterval(() => bc.postMessage(last), BEAT_MS);
      send = (r) => {
        last = r;
        bc.postMessage(r);
      };
      stop = () => {
        clearInterval(beat);
        bc.postMessage({ ...last, gone: true });
        bc.close();
      };
    }
    me.current = { id, opened: Date.now(), seen: {}, send };
    send(last); // online, even before the first message
    return () => {
      stop();
      me.current = null;
    };
  }, [kind]);

  useEffect(() => {
    const m = me.current;
    if (!m) return;
    const now = Date.now();
    let changed = false;
    for (const b of broadcasts) {
      if (!wants(kind, b) || b.withdrawn_ms || b.card_id in m.seen) continue;
      m.seen[b.card_id] = b.sent_ms && b.sent_ms > m.opened ? Math.max(0, now - b.sent_ms) : null;
      changed = true;
    }
    if (!changed) return;
    m.seen = Object.fromEntries(Object.entries(m.seen).slice(-KEEP));
    m.send({ kind, id: m.id, seen: m.seen });
  }, [kind, broadcasts]);
}

// ── ops: add up ──────────────────────────────────────────────────────────────

export type Reach = { online: Record<ScreenKind, number>; reports: Report[] };
const EMPTY: Reach = { online: { phone: 0, wall: 0, venue: 0 }, reports: [] };
let reach = EMPTY;
const subs = new Set<() => void>();
let started = false;

function publish(reports: Report[]) {
  const online = { phone: 0, wall: 0, venue: 0 };
  for (const r of reports) online[r.kind]++;
  reach = { online, reports };
  subs.forEach((f) => f());
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  const { room, channel } = roomRealtime(CHANNEL, `ops-${rid()}`);
  if (channel) {
    channel
      .on("presence", { event: "sync" }, () => {
        const st = channel.presenceState<Report>();
        const reports: Report[] = [];
        for (const list of Object.values(st)) {
          const r = list[list.length - 1];
          if (r && SCREEN_KINDS.includes(r.kind)) reports.push({ kind: r.kind, id: r.id, seen: r.seen ?? {} });
        }
        publish(reports);
      })
      .subscribe();
    return;
  }
  const last = new Map<string, { r: Report; at: number }>();
  const bc = new BroadcastChannel(`${CHANNEL}:${room}`);
  const flush = () => publish([...last.values()].map((x) => x.r));
  bc.onmessage = (e: MessageEvent<Report & { gone?: boolean }>) => {
    if (e.data.gone) last.delete(e.data.id);
    else last.set(e.data.id, { r: e.data, at: Date.now() });
    flush();
  };
  setInterval(() => {
    const cut = Date.now() - STALE_MS;
    let dropped = false;
    for (const [id, x] of last) if (x.at < cut) dropped = last.delete(id) || dropped;
    if (dropped) flush();
  }, BEAT_MS);
}

export function useReach(): Reach {
  return useSyncExternalStore(
    (cb) => {
      start();
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => reach,
    () => EMPTY,
  );
}

export type Delivery = { total: number; by: Record<ScreenKind, number>; lagMs: number | null };

/** How many open screens have one message, by kind, and the median time it took to reach them. */
export function deliveryOf(r: Reach, cardId: string): Delivery {
  const by = { phone: 0, wall: 0, venue: 0 };
  const lags: number[] = [];
  for (const rep of r.reports) {
    if (!(cardId in rep.seen)) continue;
    by[rep.kind]++;
    const lag = rep.seen[cardId];
    if (typeof lag === "number") lags.push(lag);
  }
  lags.sort((a, b) => a - b);
  const lagMs = lags.length ? lags[Math.floor((lags.length - 1) / 2)] : null;
  return { total: by.phone + by.wall + by.venue, by, lagMs };
}
