import Link from "next/link";

const SCREENS = [
  { href: "/ops", name: "Ops console", what: "Signals, situation cards, Approve" },
  { href: "/wall", name: "LED wall", what: "What the crowd sees" },
  { href: "/phone", name: "Visitor phone", what: "Push + bot, five languages" },
];

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-10 p-8">
      <div className="text-center">
        <p className="text-xs font-mono tracking-[0.3em] text-orange-400">HACKSTAGE · LIVE &amp; FESTIVALS</p>
        <h1 className="mt-3 text-5xl font-semibold tracking-tight">Houston</h1>
        <p className="mt-3 max-w-md text-zinc-400">Live mission control for NIBIRU and Beach, Please!</p>
      </div>
      <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-3">
        {SCREENS.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 transition hover:border-orange-500"
          >
            <div className="font-mono text-sm text-orange-400">{s.href}</div>
            <div className="mt-2 text-lg font-medium">{s.name}</div>
            <div className="mt-1 text-sm text-zinc-400">{s.what}</div>
          </Link>
        ))}
      </div>
      <p className="text-xs text-zinc-500">Open each screen in its own tab: they share one live state.</p>
    </main>
  );
}
