"use client";

import { useEffect, useState } from "react";
import { LEGS, arrivalStatus, type ArrivalStatus } from "@/lib/festival";
import { AIRPORTS } from "@/lib/geo/project";
import { RECORDED_SOURCE, jetAt, routeLine } from "@/lib/geo/track";
import { formatTime } from "@/lib/reducer";
import { Badge } from "@/components/ui";
import { CorridorMap, type MapJet } from "./Maps";
import { Panel, SourceTag } from "./bits";

type LiveAc = {
  hex: string;
  callsign: string | null;
  reg: string | null;
  type: string | null;
  lat: number | null;
  lon: number | null;
  alt: number | null;
  onGround: boolean;
  gs: number | null;
  heading: number | null;
  kmToConstanta: number | null;
  minToConstanta: number | null;
};

function StatusLine({ st }: { st: ArrivalStatus }) {
  switch (st.kind) {
    case "on_site":
      return <Badge tone="ok">on site</Badge>;
    case "driving":
      return <Badge tone="signal">on the road · ETA {st.onSite}</Badge>;
    case "scheduled":
      return <Badge>departs {st.dep}</Badge>;
    case "late_on_ground":
      return (
        <Badge tone="alert" pulse>
          not departed · +{st.lateMin} min
        </Badge>
      );
    case "airborne":
      return (
        <Badge tone="signal" pulse>
          in the air · lands {st.arr}
        </Badge>
      );
    case "landed":
      return <Badge tone="flare">landed {st.arr} · convoy ETA {st.onSite}</Badge>;
  }
}

/** Artist arrivals: who is on site, who is on the way, and where their jets are. */
export function Arrivals({ minutes }: { minutes: number }) {
  const [query, setQuery] = useState("");
  const [locked, setLocked] = useState<string | null>(null);
  const [live, setLive] = useState<{ ac: LiveAc | null; note?: string; at: number } | null>(null);
  const [picks, setPicks] = useState<LiveAc[] | null>(null);
  const [busy, setBusy] = useState(false);

  // While locked on, refresh the real position every 20 s.
  useEffect(() => {
    if (!locked) return;
    let stop = false;
    const load = () =>
      fetch(`/api/live/aircraft?q=${encodeURIComponent(locked)}`)
        .then((r) => r.json())
        .then((d) => !stop && setLive({ ac: d.aircraft ?? null, note: d.note ?? d.error, at: Date.now() }))
        .catch(() => !stop && setLive({ ac: null, note: "Live source unreachable", at: Date.now() }))
        .finally(() => !stop && setBusy(false));
    load();
    const id = setInterval(load, 20_000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [locked]);

  const lockOn = (q: string) => {
    const v = q.trim().toUpperCase();
    if (!v) return;
    setBusy(true);
    setLive(null);
    setLocked(v);
    setPicks(null);
  };

  const loadPicks = () => {
    setBusy(true);
    fetch("/api/live/aircraft?pick=1")
      .then((r) => r.json())
      .then((d) => setPicks(d.jets ?? []))
      .catch(() => setPicks([]))
      .finally(() => setBusy(false));
  };

  const jets: MapJet[] = [];
  const rows = LEGS.map((leg) => {
    const st = arrivalStatus(leg, minutes);
    if (leg.how === "jet" && leg.fromAp) {
      const useRec = !!leg.recordedTrack;
      if (st.kind === "airborne") {
        const p = jetAt(leg.fromAp, st.progress, useRec);
        jets.push({ id: leg.artist, label: `${leg.artist} · ${leg.callsign}`, ...p, tone: "signal" });
      } else if (st.kind === "late_on_ground" || st.kind === "scheduled") {
        const a = AIRPORTS[leg.fromAp];
        jets.push({
          id: leg.artist,
          label: `${leg.artist} · ${leg.callsign}`,
          lon: a.lon,
          lat: a.lat,
          heading: 0,
          ground: true,
          tone: st.kind === "late_on_ground" ? "alert" : "muted",
        });
      }
    }
    const air = st.kind === "airborne" && leg.fromAp ? jetAt(leg.fromAp, st.progress, !!leg.recordedTrack) : null;
    return { leg, st, air };
  });
  if (live?.ac && live.ac.lat != null && live.ac.lon != null)
    jets.push({
      id: "live",
      label: `LIVE · ${live.ac.reg ?? live.ac.callsign ?? live.ac.hex}`,
      lon: live.ac.lon,
      lat: live.ac.lat,
      heading: live.ac.heading ?? 0,
      ground: live.ac.onGround,
      tone: "live",
    });

  const nova = LEGS.find((l) => l.recordedTrack)!;

  return (
    <Panel
      title="Artist arrivals"
      right={<span className="font-mono text-xs text-ink-3">{LEGS.filter((l) => arrivalStatus(l, minutes).kind === "on_site").length}/{LEGS.length} on site</span>}
    >
      <CorridorMap jets={jets} route={routeLine(nova.fromAp!, true)} />

      <ul className="mt-4 divide-y divide-ink/[.07] text-sm">
        {rows.map(({ leg, st, air }) => (
          <li key={leg.artist} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
            <span className="w-28 font-display font-semibold tracking-tight">{leg.artist}</span>
            <span className="flex-1 text-ink-2">
              {leg.how === "jet" ? `Private jet ${leg.callsign} · ${leg.from} → Constanța` : leg.how === "car" ? `Car · ${leg.from}` : leg.from}
              {air && (
                <span className="ml-2 font-mono text-xs text-ink-3">
                  FL{Math.round(air.alt / 100)} · {air.gs} kt
                </span>
              )}
            </span>
            <StatusLine st={st} />
          </li>
        ))}
      </ul>

      {/* Track any real aircraft: the same lookup Houston does for an artist's tail number. */}
      <div className="mt-4 rounded-phi-4 border border-white/50 bg-white/40 p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-sm font-semibold">Track an aircraft</p>
          <SourceTag live>adsb.lol · real time</SourceTag>
        </div>
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            lockOn(query);
          }}
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tail number or callsign, e.g. D-ALIN"
            className="min-w-0 flex-1 rounded-full border border-ink/10 bg-white/70 px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-signal/40"
          />
          <button className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper hover:bg-[#241d4d]" disabled={busy}>
            Track
          </button>
          <button
            type="button"
            onClick={loadPicks}
            className="glass-inset rounded-full px-4 py-2 text-sm font-medium text-ink-2 hover:bg-white/60"
            disabled={busy}
          >
            Jets in the air now
          </button>
        </form>

        {picks && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {picks.length === 0 && <span className="text-sm text-ink-3">No jets returned right now.</span>}
            {picks.map((j) => (
              <button
                key={j.hex}
                onClick={() => {
                  setQuery(j.reg ?? j.hex);
                  lockOn(j.reg ?? j.hex);
                }}
                className="rounded-full bg-white/70 px-3 py-1 font-mono text-xs text-ink ring-1 ring-ink/10 hover:ring-signal/60"
              >
                {j.reg ?? j.hex} · {j.type} · {j.kmToConstanta} km
              </button>
            ))}
          </div>
        )}

        {locked && (
          <div className="mt-3 text-sm">
            {busy && !live && <span className="text-ink-3">Looking up {locked}…</span>}
            {live && live.ac && (
              <p className="text-ink">
                <span className="font-mono font-semibold">{live.ac.reg ?? live.ac.hex}</span>
                {live.ac.type && <span className="text-ink-3"> · {live.ac.type}</span>}
                {live.ac.onGround ? (
                  <span className="font-medium text-[#a82e22]"> · on the ground: no take-off yet</span>
                ) : (
                  <>
                    {" "}
                    · {live.ac.alt?.toLocaleString("en")} ft · {Math.round(live.ac.gs ?? 0)} kt · {live.ac.kmToConstanta} km from
                    Constanța
                    {live.ac.minToConstanta != null && <span className="text-ink-3"> (≈{live.ac.minToConstanta} min at this speed)</span>}
                  </>
                )}
                <span className="ml-2 font-mono text-xs text-ink-3">updated {formatTime(new Date(live.at).getHours() * 60 + new Date(live.at).getMinutes())}</span>
              </p>
            )}
            {live && !live.ac && (
              <p className="text-[#8a5512]">
                {locked}: {live.note ?? "not visible right now"}
              </p>
            )}
          </div>
        )}
      </div>

      <p className="mt-3 text-xs leading-relaxed text-ink-3">
        Artists and flights are fictional.{" "}
        {RECORDED_SOURCE ? `NOVA's path replays a real flight track (${RECORDED_SOURCE}).` : "Jet paths are simulated."} Tracked
        aircraft are real, live.
      </p>
    </Panel>
  );
}
