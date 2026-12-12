import Link from "next/link";
import { Logo } from "@/components/ui";

const SCREENS = [
  { href: "/wall", name: "LED wall" },
  { href: "/phone", name: "Visitor phone" },
];

export default function Home() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 py-16">
      {/* Orbit rings echoing the logo mark */}
      <svg
        aria-hidden
        viewBox="0 0 1000 1000"
        className="pointer-events-none absolute top-1/2 left-1/2 w-[1100px] max-w-none -translate-x-1/2 -translate-y-1/2 -rotate-[18deg] opacity-60"
      >
        <ellipse cx="500" cy="500" rx="480" ry="170" fill="none" stroke="#3f88c5" strokeOpacity=".22" />
        <ellipse cx="500" cy="500" rx="380" ry="120" fill="none" stroke="#140f2d" strokeOpacity=".08" />
        <circle cx="905" cy="410" r="5" fill="#e8a44f" />
      </svg>

      <div className="rise relative flex flex-col items-center text-center">
        <Logo className="w-[300px] sm:w-[420px]" />
        <p className="font-display mt-10 max-w-2xl text-2xl text-balance leading-snug font-medium tracking-tight text-ink sm:text-3xl">
          Live mission control for NIBIRU and Beach,&nbsp;Please!
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/ops"
            className="group inline-flex items-center gap-2 rounded-full bg-ink py-3.5 pr-5 pl-6 text-base font-semibold text-paper shadow-[0_1.5rem_3rem_-1.5rem_rgb(20_15_45/.6)] transition hover:bg-[#241d4d]"
          >
            Open ops console
            <span className="transition group-hover:translate-x-0.5">→</span>
          </Link>
          {SCREENS.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="glass-inset rounded-full px-5 py-3.5 text-base font-medium text-ink transition hover:bg-white/60"
            >
              {s.name}
            </Link>
          ))}
        </div>

        <p className="mt-6 text-sm text-ink-3">Open each screen in its own tab: they share one live state.</p>
      </div>
    </main>
  );
}
