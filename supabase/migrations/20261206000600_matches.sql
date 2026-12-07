-- Match snapshots: the latest deterministic score of each catalog entity for each user.
--
-- Scores are computed on the server by src/lib/matching (pure function of the user's
-- profile and the catalog record). A row is (re)written only when the inputs change,
-- detected via input_hash, so the table records which inputs and algorithm version
-- produced the score a user saw. founder_id is null for a company-level score.

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  startup_id uuid not null references public.startups (id) on delete cascade,
  founder_id uuid references public.founders (id) on delete cascade,
  score smallint not null check (score between 0 and 100),
  confidence text not null check (confidence in ('high', 'medium', 'low')),
  coverage numeric(4, 3) not null check (coverage between 0 and 1),
  components jsonb not null check (jsonb_typeof(components) = 'array' and jsonb_array_length(components) = 6),
  reasons jsonb not null default '[]'::jsonb check (jsonb_typeof(reasons) = 'array' and jsonb_array_length(reasons) <= 3),
  missing jsonb not null default '[]'::jsonb check (jsonb_typeof(missing) = 'array'),
  weights jsonb not null check (jsonb_typeof(weights) = 'object'),
  algorithm_version text not null check (char_length(algorithm_version) between 1 and 20),
  input_hash text not null check (input_hash ~ '^[0-9a-f]{64}$'),
  computed_at timestamptz not null default now(),
  constraint matches_one_per_entity unique nulls not distinct (user_id, startup_id, founder_id)
);

create index matches_user_score_idx on public.matches (user_id, score desc);
create index matches_founder_idx on public.matches (founder_id) where founder_id is not null;
create index matches_startup_idx on public.matches (startup_id);

alter table public.matches enable row level security;

create policy "matches: read own" on public.matches
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "matches: insert own" on public.matches
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "matches: update own" on public.matches
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "matches: delete own" on public.matches
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.matches from anon;
grant select, insert, update, delete on public.matches to authenticated;
