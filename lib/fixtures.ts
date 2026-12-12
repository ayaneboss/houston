import type { ScenarioEvent, SituationCard } from "./types";

// One hand-written event + card to prove the pipe end to end before the scenario
// player (step 2) and the real 2027 script (12:30 handover) exist.
// BG / HU / DE text is a draft: the non-technical teammate gets it checked by native speakers.

export const TEST_EVENT: ScenarioEvent = {
  t: "20:15",
  type: "flight",
  title: "NOVA's jet still on the ground in Milan",
  data: { planned_takeoff: "19:00", new_landing: "23:05", set_time: "23:00" },
};

export const TEST_CARD: SituationCard = {
  id: "c-test",
  severity: "high",
  title: "Headliner will land after their set time",
  what_happened:
    "NOVA's jet is still on the ground in Milan, 75 min after planned take-off. New landing 23:05; set planned 23:00.",
  options: [
    { label: "Swap with the 00:30 act", recommended: true },
    { label: "Push all sets 60 min" },
    { label: "Wait" },
  ],
  needs_artist_ok: true,
  message: {
    ro: "NOVA urcă pe scenă la 00:30. Programul s-a schimbat: artistul de la 00:30 cântă acum la 23:00.",
    en: "NOVA now plays at 00:30. Schedule change: the 00:30 act moves to 23:00.",
    bg: "NOVA излиза на сцената в 00:30. Промяна в програмата: изпълнителят от 00:30 излиза в 23:00.",
    hu: "NOVA 00:30-kor lép színpadra. Programváltozás: a 00:30-as fellépő 23:00-kor kezd.",
    de: "NOVA spielt jetzt um 00:30. Programmänderung: der Act von 00:30 spielt um 23:00.",
  },
  channels: ["wall", "push", "stories", "bot"],
  status: "pending",
};
