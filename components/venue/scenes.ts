import type { Lang } from "@/lib/types";
import type { Shape } from "@/lib/graphics/render";

// Screen positions measured on each stage photo (from the venue spec's screens.json).
// pos = [left, top, width, height] in % of the image. occ = bands of the panel hidden by a
// speaker or truss (masked out so the photo stays in front). safe = where the text goes.
export type ScreenType = "circle" | "main" | "arch" | "tall" | "wide" | "ticker";
export type Screen = {
  id: string;
  type: ScreenType;
  lang: Lang;
  pos: [number, number, number, number];
  occ?: [number, number][];
  safe?: [number, number];
  /** post layout to use; default: the round post on circles, otherwise by the screen's shape */
  shape?: Shape;
};
export type Scene = { id: string; image: string; w: number; h: number; name: string; screens: Screen[] };

export const SCENES: Scene[] = [
  {
    id: "ring",
    image: "/venue/nibiru-ring.jpg",
    w: 1672,
    h: 941,
    name: "Main stage · ring",
    screens: [
      { id: "main", type: "circle", lang: "en", pos: [38.3, 17.6, 23.2, 38.5] },
      { id: "ll", type: "wide", lang: "ro", pos: [4.3, 57.2, 23.3, 9.1], shape: "band" },
      { id: "rl", type: "wide", lang: "de", pos: [73.3, 57.3, 19.3, 8.9], shape: "band" },
      { id: "lu", type: "wide", lang: "bg", pos: [4.7, 35.4, 24.6, 7.1], occ: [[45.0, 68.6]], safe: [0, 45.0], shape: "band" },
      { id: "ru", type: "wide", lang: "hu", pos: [68.2, 35.7, 27.2, 7.1], occ: [[41.0, 62.6]], safe: [62.6, 100], shape: "band" },
      { id: "lm", type: "ticker", lang: "en", pos: [0.0, 45.2, 28.9, 7.4], occ: [[62.1, 73.7]], safe: [0, 62.1], shape: "band" },
      { id: "rm", type: "ticker", lang: "en", pos: [68.2, 45.3, 31.6, 7.3], occ: [[35.7, 45.7]], safe: [45.7, 100], shape: "band" },
    ],
  },
  {
    id: "stage",
    image: "/venue/nibiru-stage.jpg",
    w: 1672,
    h: 941,
    name: "Main stage · close-up",
    screens: [
      { id: "main", type: "main", lang: "en", pos: [34.9, 35.6, 30.2, 22.3] },
      { id: "arch", type: "arch", lang: "en", pos: [34.8, 18.9, 30.3, 11.6] },
      { id: "left", type: "tall", lang: "ro", pos: [16.3, 25.2, 7.1, 22.5] },
      { id: "right", type: "tall", lang: "de", pos: [76.7, 25.2, 7.1, 22.6] },
      { id: "bl", type: "wide", lang: "bg", pos: [11.3, 51.4, 14.8, 10.7] },
      { id: "br", type: "wide", lang: "hu", pos: [74.8, 51.4, 13.9, 10.7] },
    ],
  },
];

/** CSS mask that hides the bands covered by speakers or truss. */
export function occMask(occ?: [number, number][]) {
  if (!occ?.length) return undefined;
  const stops = occ.flatMap(([a, b]) => [`black ${a}%`, `transparent ${a}%`, `transparent ${b}%`, `black ${b}%`]);
  return `linear-gradient(90deg, black 0%, ${stops.join(", ")}, black 100%)`;
}
