"use client";

import { useLayoutEffect, useRef } from "react";
import { renderGraphic, type Shape } from "@/lib/graphics/render";
import { fill, type Brand, type Template } from "@/lib/graphics/templates";
import type { Lang } from "@/lib/types";

const LOGOS = { bp: "/brand/bp-logo.svg", nibiru: "/brand/nibiru-logo.svg" };

/**
 * One stage screen drawn with the post renderer (lib/graphics/render.tsx), the code behind the
 * Instagram stories and the LED-wall PNGs. It lays out at the screen's nominal resolution, then
 * scales to the photo, so the screen is the same design as the post, not a look-alike.
 */
export function Poster({
  t,
  vars,
  brand,
  lang,
  w,
  h,
  round,
  shape,
}: {
  t: Template;
  vars: Record<string, string>;
  brand: Brand;
  lang: Lang;
  w: number;
  h: number;
  round?: boolean;
  shape?: Shape;
}) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  // scale before the first paint (and on resize), straight on the element: no hidden frame on a remount
  useLayoutEffect(() => {
    const el = box.current;
    const art = inner.current;
    if (!el || !art) return;
    const scale = () => {
      art.style.transform = `scale(${el.getBoundingClientRect().width / w})`;
      art.style.visibility = "visible";
    };
    scale();
    const ro = new ResizeObserver(scale);
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);

  return (
    <div ref={box} className="v-poster" aria-label={`${fill(t.copy[lang].kicker, vars)}: ${fill(t.copy[lang].head, vars)}`}>
      <div ref={inner} style={{ width: w, height: h, transformOrigin: "0 0", visibility: "hidden" }}>
        {renderGraphic({ t, brand, lang, w, h, vars, round, shape }, LOGOS)}
      </div>
    </div>
  );
}
