-- Houston: one row per room holds the whole live state; Realtime pushes changes to every screen.
-- Paste into Supabase → SQL Editor → Run. Safe to run twice.

create table if not exists public.houston_state (
  id          text primary key,
  state       jsonb not null,
  updated_at  timestamptz not null default now()
);

alter table public.houston_state enable row level security;

-- Hackathon demo: anyone with the public key can read and write the demo state.
-- Lock writes to the ops screen before any real deployment.
drop policy if exists "houston read"  on public.houston_state;
drop policy if exists "houston write" on public.houston_state;
drop policy if exists "houston update" on public.houston_state;
create policy "houston read"   on public.houston_state for select using (true);
create policy "houston write"  on public.houston_state for insert with check (true);
create policy "houston update" on public.houston_state for update using (true) with check (true);

do $$ begin
  alter publication supabase_realtime add table public.houston_state;
exception when duplicate_object then null; end $$;
