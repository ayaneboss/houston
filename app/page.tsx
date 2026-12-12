import type { ReactNode } from "react";
import { Eyebrow, Logo } from "@/components/ui";

/* Public landing page: explains Houston. The live screens are not linked from here;
   the demo goes in the #demo slot below. */

const NAV = [
  { href: "#how", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#demo", label: "Demo" },
];

const STEPS: { n: string; title: string; text: string; icon: ReactNode }[] = [
  {
    n: "01",
    title: "Watch",
    text: "Flights, weather radar and traffic around the resort, checked every minute.",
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
            href="#demo"
            className="rounded-full bg-ink px-5 py-2.5 text-[15px] font-semibold text-paper transition hover:bg-[#241d4d]"
          >
            Watch the demo
          </a>
        </nav>
      </header>

      {/* Hero */}
      <section id="top" className="relative overflow-hidden px-6 pt-24 pb-16 text-center sm:pt-32">
        <svg
          aria-hidden
          viewBox="0 0 1000 1000"
          className="pointer-events-none absolute top-[42%] left-1/2 -z-10 w-[1300px] max-w-none -translate-x-1/2 -translate-y-1/2 -rotate-[16deg]"
        >
          <ellipse cx="500" cy="500" rx="485" ry="165" fill="none" stroke="#3f88c5" strokeOpacity=".25" />
          <ellipse cx="500" cy="500" rx="390" ry="118" fill="none" stroke="#140f2d" strokeOpacity=".07" />
          <circle cx="915" cy="415" r="5" fill="#e8a44f" />
        </svg>

        <div className="rise mx-auto max-w-4xl">
          <Eyebrow>Live mission control for festivals</Eyebrow>
          <h1 className="font-display mt-6 text-5xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-7xl">
            Every signal. <span className="text-signal">One response.</span>
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-ink-2 text-balance sm:text-xl">
            Houston watches flights, weather and traffic around NIBIRU and Beach, Please!, drafts what to do, and after
            one approval tells everyone: the LED wall, every phone and the bot, in five languages.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <a
              href="#demo"
              className="group inline-flex items-center gap-2 rounded-full bg-ink py-3.5 pr-5 pl-6 text-base font-semibold text-paper shadow-[0_1.5rem_3rem_-1.5rem_rgb(20_15_45/.6)] transition hover:bg-[#241d4d]"
            >
              Watch the demo <span className="transition group-hover:translate-x-0.5">→</span>
            </a>
            <a
              href="#how"
              className="glass-inset rounded-full px-6 py-3.5 text-base font-medium transition hover:bg-white/60"
            >
              How it works
            </a>
          </div>
        </div>
      </section>

      {/* Demo slot */}
      <section id="demo" className="scroll-mt-28 px-4 pb-28">
        <div className="glass mx-auto max-w-6xl rounded-phi-5 p-3 sm:p-4">
          {/* Put the demo (video, embed or screenshot) inside this frame. */}
          <div className="relative grid aspect-video place-items-center overflow-hidden rounded-phi-4 bg-gradient-to-br from-ink via-[#1d2350] to-[#24508a]">
            <div className="flex flex-col items-center gap-5 text-paper">
              <span className="grid h-20 w-20 place-items-center rounded-full bg-paper/95 text-ink shadow-xl">
                <svg viewBox="0 0 24 24" className="ml-1 h-7 w-7" fill="currentColor" aria-hidden>
                  <path d="M7 4.5v15l12.5-7.5z" />
                </svg>
              </span>
              <span className="font-mono text-xs tracking-[0.3em] text-paper/60 uppercase">Demo coming here</span>
            </div>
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
              Artist flights, rain radar and road traffic arrive in one place, in order, in plain words.
            </p>
            <ul className="mt-7 space-y-2.5">
              {[
                { t: "19:15", type: "flight", dot: "bg-signal", text: "Headliner's jet hasn't left Milan, 15 min past take-off" },
                { t: "22:40", type: "weather", dot: "bg-[#2a9bb0]", text: "Storm cell 20 min away, moving south-east" },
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
              Each card shows what happened, the recommended option and the exact message. One click sends it.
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
            The whole crowd, informed in under a minute.
          </h2>
          <div className="mt-9 flex justify-center">
            <a
              href="#demo"
              className="rounded-full bg-ink px-6 py-3.5 text-base font-semibold text-paper transition hover:bg-[#241d4d]"
            >
              Watch the demo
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
