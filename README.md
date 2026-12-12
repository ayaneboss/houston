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
Today it syncs across tabs of one browser (BroadcastChannel + localStorage);
a Supabase Realtime transport replaces it so phones on other devices update too.
