"use client";

import { useState } from "react";
import { useHouston } from "@/lib/store";
import { useReachReport } from "@/lib/reach";
import { formatTime, scenarioMinutes } from "@/lib/reducer";
import { useNow } from "@/lib/useNow";
import { Logo } from "@/components/ui";
import { ThemePicker } from "@/components/venue/ThemePicker";
import { VenueStage, useTheme } from "@/components/venue/VenueStage";
import { SCENES } from "@/components/venue/scenes";

// Every LED screen on the main stage, as the crowd would see it. Reads the same shared state
// as /wall and /phone: when ops approves a card, the screens light up one after another.
export default function Venue() {
  const s = useHouston();
  useReachReport("venue", s.broadcasts);
  const now = useNow(1000);
  const minutes = scenarioMinutes(s.clock, now || s.clock.anchorMs);
  const theme = useTheme();
  const [scene, setScene] = useState(SCENES[0].id);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-5 bg-ink p-4 text-paper sm:p-8">
      <div className="flex w-full max-w-[1600px] flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <Logo tone="dark" className="h-7" />
          <span className="font-mono text-xs tracking-[0.2em] text-paper/50 uppercase">Stage screens · {formatTime(minutes)}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div role="group" aria-label="Stage" className="flex rounded-full bg-white/10 p-1 ring-1 ring-white/15">
            {SCENES.map((x) => (
              <button
                key={x.id}
                onClick={() => setScene(x.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${scene === x.id ? "bg-paper text-ink" : "text-paper/70 hover:text-paper"}`}
              >
                {x.name}
              </button>
            ))}
          </div>
          <ThemePicker theme={theme} dark />
        </div>
      </div>

      <div className="w-full max-w-[1600px] overflow-hidden rounded-phi-4 shadow-[0_3rem_8rem_-3rem_rgb(0_0_0/.8)]">
        <VenueStage s={s} minutes={minutes} theme={theme} sceneId={scene} />
      </div>

      <p className="font-mono text-[11px] tracking-wider text-paper/40 uppercase">
        Simulation · AI-generated stage photo · Screens use the same templates as the Instagram posts, with open-licence fonts standing in for the festivals’ own
      </p>
    </main>
  );
}
