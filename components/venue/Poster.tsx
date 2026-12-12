"use client";

import { useEffect, useRef, useState } from "react";
import { renderGraphic, type Shape } from "@/lib/graphics/render";
import type { Brand, Template } from "@/lib/graphics/templates";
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
  const [k, setK] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setK(e.contentRect.width / w));
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);

  return (
    <div ref={box} className="v-poster" aria-label={`${t.copy[lang].kicker}: ${t.copy[lang].head}`}>
      <div style={{ width: w, height: h, transform: `scale(${k})`, transformOrigin: "0 0", visibility: k ? "visible" : "hidden" }}>
        {renderGraphic({ t, brand, lang, w, h, vars, round, shape }, LOGOS)}
      </div>
    </div>
  );
}
