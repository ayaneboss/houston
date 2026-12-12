import type { ReactNode } from "react";

/** Houston logo. `tone="light"` = navy artwork for light backgrounds, `"dark"` = white artwork. */
export function Logo({
  variant = "horizontal",
  tone = "light",
  className = "",
}: {
  variant?: "horizontal" | "icon";
  tone?: "light" | "dark";
  className?: string;
}) {
  const ratio = variant === "horizontal" ? "1000 / 225" : "880 / 480";
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/brand/houston-${variant}-${tone}.svg`}
      alt="Houston"
      className={className}
      style={{ aspectRatio: ratio }}
    />
  );
}

type Tone = "neutral" | "signal" | "flare" | "alert" | "ok";

const TONE: Record<Tone, { pill: string; dot: string }> = {
  neutral: { pill: "bg-ink/[.06] text-ink-2", dot: "bg-ink-3" },
  signal: { pill: "bg-signal/15 text-[#245f91]", dot: "bg-signal" },
  flare: { pill: "bg-flare/20 text-[#8a5512]", dot: "bg-flare" },
  alert: { pill: "bg-alert/12 text-[#a82e22]", dot: "bg-alert" },
  ok: { pill: "bg-ok/12 text-[#1f6e4a]", dot: "bg-ok" },
};

/** Small status pill with a coloured dot. */
export function Badge({ tone = "neutral", pulse, children }: { tone?: Tone; pulse?: boolean; children: ReactNode }) {
  const t = TONE[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide uppercase ${t.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${t.dot} ${pulse ? "pulse" : ""}`} />
      {children}
    </span>
  );
}

/** Small uppercase label above a section. */
export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p className={`font-mono text-[11px] font-medium tracking-[0.28em] text-ink-3 uppercase ${className}`}>{children}</p>
  );
}
