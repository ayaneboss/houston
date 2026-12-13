import type { ReactNode } from "react";
import { Eyebrow, Logo } from "@/components/ui";
import { ScrollVideo } from "@/components/hero/ScrollVideo";
import { IMPACT } from "@/lib/crowd/impact";

/* Public landing page: explains Houston, with the story video as the hero and a link
   to the live ops dashboard. */

const NAV = [
  { href: "#try", label: "Try it" },
  { href: "#how", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#demo", label: "Demo" },
];

const STEPS: { n: string; title: string; text: string; icon: ReactNode }[] = [
  {
    n: "01",
    title: "Watch",
    text: "Artist flights, the weather forecast and road traffic around the resort, in one feed.",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="4.5" />
        <path d="M12 12 18.5 5.5" />
      </>
    ),
  },
  {
    n: "02",
    title: "Draft",
    text: "When something changes, Houston writes a situation card: what happened, the options, the message.",
    icon: (
      <>
        <rect x="5" y="3.5" width="14" height="17" rx="3" />
        <path d="M9 8.5h6M9 12h6M9 15.5h3.5" />
      </>
    ),
  },
  {
    n: "03",
    title: "Approve",
    text: "One person on the ops team reads it and presses Approve. Nothing goes public without that.",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12.3 2.8 2.8L16.3 9.5" />
      </>
    ),
  },
  {
    n: "04",
    title: "Broadcast",
    text: "The message lands on the LED wall, visitors' phones and the bot, in five languages, at once.",
    icon: (
      <>
        <circle cx="12" cy="12" r="2" />
        <path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" />
      </>
    ),
  },
];

function Icon({ children }: { children: ReactNode }) {
  return (
    <span className="grid h-11 w-11 place-items-center rounded-phi-3 bg-gradient-to-br from-ink to-signal text-paper shadow-[0_.75rem_1.5rem_-.75rem_rgb(63_136_197/.8)]">
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        {children}
      </svg>
    </span>
  );
}

function SectionHead({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="font-display mt-4 text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl">
        {title}
      </h2>
      {text && <p className="mt-5 text-lg leading-relaxed text-ink-2 text-balance">{text}</p>}
    </div>
  );
}

const TRY: { n: string; title: string; text: string; href?: string; cta?: string }[] = [
  {
    n: "1",
    title: "Open the dashboard",
    text: "Press ▶ Play the night. Houston runs the festival night at 60× and stops at every decision, or jump straight to the storm.",
    href: "/ops",
    cta: "Open the dashboard",
  },
  {
    n: "2",
    title: "Scan the code with your phone",
    text: "The Phone QR button on the dashboard turns your phone into a festival-goer's phone in the same private room. Safety alerts are pinned in red.",
  },
  {
    n: "3",
    title: "Approve, and watch it land",
    text: "Open the LED wall and the stage screens from the dashboard header. One approval reaches all of them, and the card shows which screens got it and how fast.",
  },
];

const hm = (min: number) => `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`;
const SAFETY: { label: string; with: string; without: string }[] = [
  { label: "Site empty after the last set", with: hm(IMPACT.exit.with.emptyMin), without: hm(IMPACT.exit.without.emptyMin) },
  { label: "Longest wait at a gate", with: `${IMPACT.exit.with.worstWaitMin} min`, without: `${IMPACT.exit.without.worstWaitMin} min` },
  { label: "Medics reach an SOS", with: `${IMPACT.sos.with.medicMin} min`, without: `${IMPACT.sos.without.medicMin} min` },
  {
    label: "Fullest shelter when the storm hits",
    with: `${Math.round(IMPACT.storm.with.fullestShare * 100)}%`,
    without: `${Math.round(IMPACT.storm.without.fullestShare * 100)}%`,
  },
];

const REAL = [
  "Live aircraft positions for the artists' flights (adsb.lol, public ADS-B)",
  "Live weather at Costinești, checked every 5 minutes (Open-Meteo)",
  "Sync across every device in a room, with delivery receipts from each screen",
  "Your phone, the LED wall and the stage screens, all in the browser",
  "The security console's rules: roles, approvals, escalation and the stop-show protocol",
];
const SIMULATED = [
  "The 2027 night itself: the lineup and NOVA are invented",
  "Road traffic, parking and gate scans",
  "The crowd: 150,000 people modelled on this site",
  "The 40 guards and their reports in the security console",
];

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      {/* Nav */}
      <header className="sticky top-0 z-20 px-4 pt-4">
        <nav className="glass mx-auto flex bg-white/70 max-w-6xl items-center justify-between rounded-full py-2.5 pr-2.5 pl-6">
          <a href="#top" aria-label="Houston">
            <Logo className="h-8" />
          </a>
          <div className="hidden items-center gap-8 text-[15px] text-ink-2 md:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="transition hover:text-ink">
                {n.label}
              </a>
            ))}
          </div>
          <a
            href="/ops"
            className="group inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-[15px] font-semibold text-paper transition hover:bg-[#241d4d]"
          >
            See the dashboard <span className="transition group-hover:translate-x-0.5">→</span>
          </a>
        </nav>
      </header>

      {/* Hero: the story video, scrubbed by scroll (also the demo) */}
      <div id="demo" className="pb-28">
        <ScrollVideo />
      </div>

      {/* Try it */}
      <section id="try" className="scroll-mt-28 px-4 pb-28">
        <SectionHead
          eyebrow="Try it yourself"
          title="Run the whole night in two minutes"
          text="No sign-in. Every visitor gets a private room, so nothing you approve shows up on anyone else's screens."
        />
        <div className="mx-auto mt-14 grid max-w-6xl gap-4 lg:grid-cols-3">
          {TRY.map((x) => (
            <div key={x.n} className="glass flex flex-col rounded-phi-5 p-7">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink font-mono text-sm font-semibold text-paper">{x.n}</span>
              <h3 className="font-display mt-6 text-2xl font-semibold tracking-tight">{x.title}</h3>
              <p className="mt-3 flex-1 leading-relaxed text-ink-2">{x.text}</p>
              {x.href && (
                <a
                  href={x.href}
                  className="group mt-6 inline-flex w-fit items-center gap-1.5 rounded-full bg-flare px-5 py-2.5 text-[15px] font-semibold text-ink transition hover:bg-[#eeb162]"
                >
                  {x.cta} <span className="transition group-hover:translate-x-0.5">→</span>
                </a>
              )}
            </div>
          ))}
        </div>

        <div className="glass mx-auto mt-4 flex max-w-6xl flex-col gap-5 rounded-phi-5 p-7 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-alert font-mono text-sm font-semibold text-white">4</span>
            <div>
              <h3 className="font-display text-2xl font-semibold tracking-tight">The security side: stop the show in seconds</h3>
              <p className="mt-2 max-w-3xl leading-relaxed text-ink-2">
                Guards report &ldquo;people down&rdquo; with one tap. Two reports from one zone raise a stop-show card for the safety officer, who decides.
                On approval the artist&apos;s monitor says stop the music, and a calm pause message reaches every screen and phone in your room.
              </p>
            </div>
          </div>
          <a
            href="/security"
            className="group inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-[15px] font-semibold text-paper transition hover:bg-[#241d4d]"
          >
            Open the security console <span className="transition group-hover:translate-x-0.5">→</span>
          </a>
        </div>

        <div className="mx-auto mt-4 grid max-w-6xl gap-4 lg:grid-cols-5">
          <div className="glass rounded-phi-5 p-8 lg:col-span-3">
            <h3 className="font-display text-2xl font-semibold tracking-tight">With Houston, and without</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-3">
              The same crowd of 150,000 on this site, the same random start, run twice. A model, not a forecast.
            </p>
            <div className="mt-6 overflow-hidden rounded-phi-4 ring-1 ring-ink/[.06]">
              <div className="grid grid-cols-[1fr_7.5rem_7.5rem] bg-ink/[.04] px-4 py-2 font-mono text-[11px] tracking-wider text-ink-3 uppercase">
                <span />
                <span className="text-right text-signal">Houston</span>
                <span className="text-right">Without</span>
              </div>
              {SAFETY.map((r) => (
                <div key={r.label} className="grid grid-cols-[1fr_7.5rem_7.5rem] items-baseline border-t border-ink/[.06] bg-white/40 px-4 py-3">
                  <span className="text-sm text-ink">{r.label}</span>
                  <span className="text-right font-mono text-lg font-semibold text-ink tabular-nums">{r.with}</span>
                  <span className="text-right font-mono text-lg text-ink-3 tabular-nums">{r.without}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
              <a href="/crowd" className="text-signal hover:underline">Watch the crowd model ↗</a>
              <a href="/report" className="text-signal hover:underline">Night report ↗</a>
            </div>
          </div>

          <div className="glass rounded-phi-5 p-8 lg:col-span-2">
            <h3 className="font-display text-2xl font-semibold tracking-tight">What&apos;s real, what&apos;s simulated</h3>
            <div className="mt-5 font-mono text-[11px] tracking-wider text-[#2f7a4a] uppercase">Real today</div>
            <ul className="mt-2 space-y-2 text-sm leading-snug text-ink">
              {REAL.map((x) => (
                <li key={x} className="flex gap-2">
                  <span className="text-[#2f7a4a]">●</span>
                  {x}
                </li>
              ))}
            </ul>
            <div className="mt-5 font-mono text-[11px] tracking-wider text-ink-3 uppercase">Simulated, by design</div>
            <ul className="mt-2 space-y-2 text-sm leading-snug text-ink-2">
              {SIMULATED.map((x) => (
                <li key={x} className="flex gap-2">
                  <span className="text-ink-3">○</span>
                  {x}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-28 px-4 pb-28">
        <SectionHead
          eyebrow="How it works"
          title="From a late flight to a calm crowd"
          text="Four steps, one person in the loop. Houston does the watching and the writing; your team makes the call."
        />
        <div className="mx-auto mt-14 grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <div key={s.n} className="glass rounded-phi-5 p-7">
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm text-ink-3">{s.n}</span>
                <Icon>{s.icon}</Icon>
              </div>
              <h3 className="font-display mt-10 text-2xl font-semibold tracking-tight">{s.title}</h3>
              <p className="mt-3 leading-relaxed text-ink-2">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-28 px-4 pb-28">
        <SectionHead
          eyebrow="Features"
          title="One screen for the whole night"
          text="Built for the people running the event: plain language, big buttons, obvious status."
        />
        <div className="mx-auto mt-14 grid max-w-6xl gap-4 lg:grid-cols-5">
          {/* Signals */}
          <div className="glass rounded-phi-5 p-8 lg:col-span-3">
            <h3 className="font-display text-2xl font-semibold tracking-tight">Every signal in one feed</h3>
            <p className="mt-3 max-w-md leading-relaxed text-ink-2">
              Artist flights, the rain forecast and road traffic arrive in one place, in order, in plain words.
            </p>
            <ul className="mt-7 space-y-2.5">
              {[
                { t: "19:15", type: "flight", dot: "bg-signal", text: "Headliner's jet hasn't left Milan, 15 min past take-off" },
                { t: "22:40", type: "weather", dot: "bg-[#2a9bb0]", text: "Storm cell 20 min away, coming in from the west" },
                { t: "16:00", type: "traffic", dot: "bg-flare", text: "DN39 from Eforie at 2× normal travel time" },
              ].map((r) => (
                <li key={r.t} className="glass-inset flex items-center gap-4 rounded-phi-4 px-4 py-3 text-sm">
                  <span className="font-mono text-ink-3">{r.t}</span>
                  <span className="inline-flex w-20 items-center gap-1.5 font-mono text-[11px] text-ink-2 uppercase">
                    <span className={`h-1.5 w-1.5 rounded-full ${r.dot}`} />
                    {r.type}
                  </span>
                  <span className="flex-1 text-ink">{r.text}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Approve */}
          <div className="glass flex flex-col rounded-phi-5 p-8 lg:col-span-2">
            <h3 className="font-display text-2xl font-semibold tracking-tight">One approval, nothing else</h3>
            <p className="mt-3 leading-relaxed text-ink-2">
              Each card shows what happened, the options and the exact message. One click sends the recommended one; any other choice is one click too.
            </p>
            <div className="glass-inset mt-7 flex-1 rounded-phi-4 p-5">
              <div className="flex items-center justify-between">
                <span className="font-display font-semibold">Rain in 20 minutes</span>
                <span className="rounded-full bg-alert/12 px-2.5 py-1 text-[11px] font-semibold text-[#a82e22] uppercase">
                  high
                </span>
              </div>
              <p className="mt-3 rounded-phi-3 bg-flare/15 px-3 py-2 text-sm font-medium ring-1 ring-flare/45">
                ★ Open the Arena hall and arcades
              </p>
              <span className="mt-4 inline-block rounded-full bg-flare px-5 py-2.5 text-sm font-semibold">
                Approve &amp; send everywhere
              </span>
            </div>
          </div>

          {/* Languages + channels */}
          <div className="glass rounded-phi-5 p-8 lg:col-span-2">
            <h3 className="font-display text-2xl font-semibold tracking-tight">Five languages, every channel</h3>
            <p className="mt-3 leading-relaxed text-ink-2">
              Every message is ready in Romanian, English, Bulgarian, Hungarian and German.
            </p>
            <div className="mt-7 flex flex-wrap gap-2">
              {["RO", "EN", "BG", "HU", "DE"].map((l) => (
                <span key={l} className="glass-inset rounded-full px-4 py-2 font-mono text-sm font-medium">
                  {l}
                </span>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {["LED wall", "Phone push", "Bot"].map((c) => (
                <span key={c} className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-paper">
                  {c}
                </span>
              ))}
            </div>
          </div>

          {/* Safe */}
          <div className="glass rounded-phi-5 p-8 lg:col-span-3">
            <h3 className="font-display text-2xl font-semibold tracking-tight">Safe by default</h3>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                { h: "Ops-only cards", p: "Sensitive news, like an artist's location, stays inside the team." },
                { h: "Artist sign-off", p: "Schedule changes wait for the artist team's OK before they can go out." },
                { h: "Short wall text", p: "The LED wall gets a version short enough to read from the back." },
              ].map((x) => (
                <div key={x.h} className="glass-inset rounded-phi-4 p-5">
                  <div className="font-semibold">{x.h}</div>
                  <p className="mt-2 text-sm leading-relaxed text-ink-2">{x.p}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Closing */}
      <section className="px-4 pb-20">
        <div
          className="glass mx-auto max-w-6xl rounded-phi-5 px-6 py-20 text-center"
          style={{
            background:
              "radial-gradient(40rem 14rem at 50% 0%, rgb(63 136 197 / .3), transparent 70%), radial-gradient(30rem 14rem at 90% 100%, rgb(232 164 79 / .24), transparent 70%), linear-gradient(160deg, rgb(255 255 255 / .34), rgb(255 255 255 / .14))",
          }}
        >
          <Eyebrow>Built for NIBIRU and Beach, Please!</Eyebrow>
          <h2 className="font-display mx-auto mt-4 max-w-3xl text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl">
            One approval. Every channel, five languages.
          </h2>
          <div className="mt-9 flex justify-center">
            <a
              href="/ops"
              className="group inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-base font-semibold text-paper transition hover:bg-[#241d4d]"
            >
              See the live dashboard <span className="transition group-hover:translate-x-0.5">→</span>
            </a>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 pb-10 text-sm text-ink-3">
        <Logo variant="icon" className="h-6" />
        <span>Houston · HackStage 2026 · Bucharest</span>
      </footer>
    </main>
  );
}
