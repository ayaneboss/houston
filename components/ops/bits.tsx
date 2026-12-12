import type { ReactNode } from "react";
import type { Hour } from "@/lib/festival";

/** Glass panel with a title row. */
export function Panel({
  title,
  right,
  children,
  className = "",
}: {
  title: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`glass rounded-phi-5 p-5 ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  );
}

/** Minimal weather glyphs, drawn in brand colours. */
export function SkyIcon({ sky, className = "h-6 w-6" }: { sky: Hour["sky"]; className?: string }) {
  const sun = <circle cx="12" cy="12" r="4.5" fill="#e8a44f" />;
  const rays = (
    <g stroke="#e8a44f" strokeWidth="1.6" strokeLinecap="round">
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <line key={a} x1="12" y1="3.2" x2="12" y2="5" transform={`rotate(${a} 12 12)`} />
      ))}
    </g>
  );
  const cloud = (fill: string) => (
    <path d="M7 18.5h10a3.6 3.6 0 0 0 .4-7.2A5 5 0 0 0 8 10.4 4 4 0 0 0 7 18.5Z" fill={fill} />
  );
  const drops = (
    <g stroke="#3f88c5" strokeWidth="1.6" strokeLinecap="round">
      <line x1="9" y1="20" x2="8.2" y2="22.4" />
      <line x1="13" y1="20" x2="12.2" y2="22.4" />
      <line x1="17" y1="20" x2="16.2" y2="22.4" />
    </g>
  );
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {sky === "sun" && (
        <>
          {rays}
          {sun}
        </>
      )}
      {sky === "clear" && <path d="M15.5 4.5a7.5 7.5 0 1 0 4 13.4A6 6 0 0 1 15.5 4.5Z" fill="#4a4664" />}
      {sky === "partly" && (
        <>
          <g transform="translate(-3 -3)">
            {rays}
            {sun}
          </g>
          {cloud("#ffffff")}
          <path d="M7 18.5h10a3.6 3.6 0 0 0 .4-7.2A5 5 0 0 0 8 10.4 4 4 0 0 0 7 18.5Z" fill="none" stroke="#c9c6d6" />
        </>
      )}
      {sky === "cloud" && cloud("#b9b5c9")}
      {sky === "shower" && (
        <g transform="translate(0 -3)">
          {cloud("#8f8aa6")}
          {drops}
        </g>
      )}
      {sky === "storm" && (
        <g transform="translate(0 -3)">
          {cloud("#4a4664")}
          {drops}
          <path d="m12.5 15.5-2 3.5h2.4l-1.4 3.4" stroke="#e8a44f" strokeWidth="1.6" fill="none" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}

/** Small "LIVE" / "SIMULATED" source tag. */
export function SourceTag({ live, children }: { live?: boolean; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase ${
        live ? "bg-ok/12 text-[#1f6e4a]" : "bg-ink/[.06] text-ink-3"
      }`}
    >
      {live && <span className="pulse h-1.5 w-1.5 rounded-full bg-ok" />}
      {children}
    </span>
  );
}
