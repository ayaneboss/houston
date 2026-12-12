import { rainAtSite, stormCell } from "../festival";
import { effectiveLineup } from "../live";
import { toMinutes } from "../scenarios";
import type { HoustonState } from "../types";
import type { Scene } from "./sim";

// Which crowd scene the ops day is in, and whether Houston's guidance for it has gone out.
// The storm and exit guidance only count once ops approved the matching card.

const approved = (s: HoustonState, id: string) => s.cards.some((c) => c.id === id && c.status === "approved");

export function sceneFor(s: HoustonState, m: number): { scene: Scene; houston: boolean } {
  if (m >= toMinutes("05:30")) return { scene: "exit", houston: approved(s, "c5") };
  const cell = stormCell(m);
  if (rainAtSite(m) > 0 || (cell?.approaching && cell.etaMin <= 25)) return { scene: "storm", houston: approved(s, "c3") };
  const head = effectiveLineup(s).find((l) => l.headliner);
  if (head && m >= head.start - 25 && m < head.start + 10) return { scene: "surge", houston: true };
  return { scene: "evening", houston: true };
}

