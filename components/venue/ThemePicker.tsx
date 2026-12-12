"use client";

import { THEMES, writeTheme, type Theme } from "./announce";

/** Segmented control for the screens' look: the festival's brand or Houston's. */
export function ThemePicker({ theme, dark = false }: { theme: Theme; dark?: boolean }) {
  return (
    <div
      role="group"
      aria-label="Screen style"
      className={`flex rounded-full p-1 ${dark ? "bg-white/10 ring-1 ring-white/15" : "glass-inset"}`}
    >
      {THEMES.map((t) => (
        <button
          key={t.id}
          onClick={() => writeTheme(t.id)}
          aria-pressed={theme === t.id}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
            theme === t.id
              ? dark
                ? "bg-paper text-ink"
                : "bg-ink text-paper"
              : dark
                ? "text-paper/70 hover:text-paper"
                : "text-ink-2 hover:bg-white/50"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
