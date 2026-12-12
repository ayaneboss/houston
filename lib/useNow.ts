"use client";

import { useEffect, useState } from "react";

/** Re-renders every `ms` so the scenario clock ticks on screen. */
export function useNow(ms = 250) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, ms);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [ms]);
  return now;
}
