# Houston

Live mission control for NIBIRU and Beach, Please! (HackStage, challenge 04 · Live & Festivals).

## Try it in two minutes

Live: **https://houston-app-kappa.vercel.app** (no sign-in; every visitor gets a private room).

1. Open **`/ops`** and press **▶ Play the night**. The night runs at 60× and stops at every
   decision. Or jump straight to the late headliner, the storm or the exit.
2. Press **Phone QR** in the dashboard header and scan it: your phone becomes a festival-goer's phone in
   your room. Safety alerts (stop show, evacuation, lightning) are pinned in red, and Android
   phones buzz.
3. Open the LED wall and the stage screens from the dashboard header, then press **Approve**.
   Every screen updates at once, and the card shows which screens got it and how fast.
4. When the night ends, read the **night report** (`/report`): what you sent, how fast, and
   the crowd model with and without Houston.
5. Open the **security console** (`/security`, linked from the dashboard header). Under
   *Scenarii demo* pick *23:51 · Persoane căzute la Main Stage* and confirm the stop-show card:
   the artist's monitor says stop the music, and the pause message reaches the phones and
   screens of your room as a red safety alert. Type `reia show-ul` to resume (or `anulează
   ultima` to undo) and the message is withdrawn everywhere.

| | With Houston | Without |
|---|---|---|
| Site empty after the last set | 1 h 47 min | 2 h 27 min |
| Longest wait at a gate | 19 min | 113 min |
| Medics reach an SOS | 0.9 min | 2 min |
| Fullest shelter when the storm hits | 150% of capacity | 319% |

Simulated: the same crowd of 150,000 on this site (3,000 agents × 50 people, seed 7), run
twice, on the official Beach, Please! 2026 site map. Reproduce with `bun scripts/impact.ts`; a test fails if the table and the model drift.

**Real today:** live aircraft positions (adsb.lol, public ADS-B), live weather at Costinești
(Open-Meteo), sync and delivery receipts across devices (Supabase Realtime).
**Simulated, by design:** the 2027 night (the lineup and NOVA are invented), traffic,
parking, gate scans and the crowd.

**Tools and data:** Next.js, Supabase, adsb.lol (ODbL), Open-Meteo, Claude Code,
Higgsfield/Kling (the landing animation is AI-assisted and labelled as such).

```bash
npm install
npm run dev   # http://localhost:3000
```

| Route    | What it is                                         |
|----------|----------------------------------------------------|
| `/ops`   | Ops console: clock, signals, situation cards, Approve |
| `/wall`  | Mock LED wall, cycles the latest message in RO/EN/BG/HU/DE |
| `/phone` | Visitor phone: live updates, language picker       |
| `/venue` | Every LED screen on the main stage, as the crowd sees it |
| `/crowd` | Crowd model: 150,000 people, five scenes with and without Houston |
| `/report`| Night report: this room's night, and the model with and without Houston |
| `/security` | Security console: guards, zones, roles and the stop-show protocol (in Romanian; `public/command/index.html`, framed and bridged to the room) |

All of them read one shared state (`lib/store.ts`, reducer in `lib/reducer.ts`).

- **Supabase set** (`.env.local`, see `.env.example`, run `supabase/setup.sql` once): every
  device updates live. Add `?room=name` to all three URLs for a separate demo room.
- **No keys**: tabs of one browser stay in sync (offline fallback).

The night is driven by `lib/scenarios/beach-please-2027.json` (fictional; headliner NOVA is
invented). `/ops` runs the scenario player: 1×/10×/60×, jump to any event, auto-pause on
high-severity alerts. Card text and all five translations are pre-written in the script so
the demo is identical every time and costs nothing to run.
