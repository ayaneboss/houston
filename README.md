# Houston

Live mission control for NIBIRU and Beach, Please! (HackStage, challenge 04 · Live & Festivals).

```bash
npm install
npm run dev   # http://localhost:3000
```

| Route    | What it is                                         |
|----------|----------------------------------------------------|
| `/ops`   | Ops console: clock, signals, situation cards, Approve |
| `/wall`  | Mock LED wall, cycles the latest message in RO/EN/BG/HU/DE |
| `/phone` | Visitor phone: live updates, language picker       |

All three read one shared state (`lib/store.ts`, reducer in `lib/reducer.ts`).

- **Supabase set** (`.env.local`, see `.env.example`, run `supabase/setup.sql` once): every
  device updates live. Add `?room=name` to all three URLs for a separate demo room.
- **No keys**: tabs of one browser stay in sync (offline fallback).

The night is driven by `lib/scenarios/beach-please-2027.json` (fictional; headliner NOVA is
invented). `/ops` runs the scenario player: 1×/10×/60×, jump to any event, auto-pause on
high-severity alerts. Card text and all five translations are pre-written in the script so
the demo is identical every time and costs nothing to run.
