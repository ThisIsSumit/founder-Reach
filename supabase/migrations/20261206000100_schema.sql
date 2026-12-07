-- FoundrReach core schema
-- Principles enforced at the database level:
--   * every founder record carries at least one public source URL
--   * a public email can only exist together with the URL it was found at
--   * "sent" outreach must record HOW it was sent (test-to-self / simulated / manual)

create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.startup_stage as enum (
  'idea', 'pre_seed', 'seed', 'series_a', 'series_b', 'series_c_plus', 'public', 'bootstrapped'
);

create type public.size_band as enum ('1-10', '11-50', '51-200', '201-1000', '1000+');

-- verified   : every displayed fact has a public source
-- unverified : some fields lack a source or need re-checking
-- sample     : fictional record used for demos; never a real person/company
create type public.record_type as enum ('verified', 'unverified', 'sample');

create type public.email_status as enum ('verified_public', 'unverified', 'not_available');

create type public.outreach_status as enum (
  'discovered', 'shortlisted', 'draft', 'ready_to_send', 'sent', 'replied', 'follow_up', 'closed'
);

-- test_to_self    : a real email was delivered to the user's own inbox
-- simulated       : nothing was sent; demo-only status
-- manual_external : the user states they sent it from their own mail client
create type public.send_mode as enum ('test_to_self', 'simulated', 'manual_external');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  headline text check (char_length(headline) <= 160),
  location text check (char_length(location) <= 120),
  linkedin_url text check (linkedin_url ~* '^https?://'),
  github_url text check (github_url ~* '^https?://'),
  portfolio_url text check (portfolio_url ~* '^https?://'),

  education jsonb not null default '[]'::jsonb check (jsonb_typeof(education) = 'array'),
  experience jsonb not null default '[]'::jsonb check (jsonb_typeof(experience) = 'array'),
  projects jsonb not null default '[]'::jsonb check (jsonb_typeof(projects) = 'array'),
  skills text[] not null default '{}',
  achievements text[] not null default '{}',
  interests text[] not null default '{}',

  target_roles text[] not null default '{}',
  preferred_industries text[] not null default '{}',
  preferred_stages public.startup_stage[] not null default '{}',
  preferred_locations text[] not null default '{}',
  preferred_company_sizes public.size_band[] not null default '{}',

  resume_path text,
  resume_text text check (char_length(resume_text) <= 60000),
  resume_uploaded_at timestamptz,
  -- per-field provenance: { "skills": "resume" | "user", ... }
  field_sources jsonb not null default '{}'::jsonb check (jsonb_typeof(field_sources) = 'object'),

  onboarding_step smallint not null default 0 check (onboarding_step between 0 and 4),
  onboarding_completed_at timestamptz,
  is_demo boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create an empty profile row for each new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120), ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Startups
-- ---------------------------------------------------------------------------
create table public.startups (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 120),
  domain text not null unique check (domain ~* '^[a-z0-9.-]+\.[a-z]{2,}$'),
  industry text not null,
  tags text[] not null default '{}',
  stage public.startup_stage,
  hq_city text,
  size_band public.size_band,
  founded_year smallint check (founded_year between 1990 and 2100),
  description text not null check (char_length(description) <= 1200),
  website text check (website ~* '^https?://'),
  source_url text not null check (source_url ~* '^https?://'),
  record_type public.record_type not null,
  last_verified_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint startups_verified_has_date check (record_type <> 'verified' or last_verified_at is not null)
);

create index startups_industry_idx on public.startups (industry);
create index startups_stage_idx on public.startups (stage);
create index startups_city_idx on public.startups (hq_city);
create index startups_size_idx on public.startups (size_band);
create index startups_tags_idx on public.startups using gin (tags);
create index startups_name_trgm_idx on public.startups using gin (name extensions.gin_trgm_ops);

create trigger startups_updated_at before update on public.startups
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Founders
-- ---------------------------------------------------------------------------
create table public.founders (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 120),
  designation text not null check (char_length(designation) <= 120),
  bio text check (char_length(bio) <= 1500),
  -- [{ "type": "education"|"work", "title": text, "org": text, "source_url": text }]
  background jsonb not null default '[]'::jsonb check (jsonb_typeof(background) = 'array'),
  interests text[] not null default '{}',
  linkedin_url text check (linkedin_url ~* '^https?://'),
  public_email text check (public_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  email_source_url text check (email_source_url ~* '^https?://'),
  email_status public.email_status not null default 'not_available',
  source_urls text[] not null check (cardinality(source_urls) >= 1),
  record_type public.record_type not null,
  last_verified_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- An email can never exist without provenance.
  constraint founders_email_needs_source check (public_email is null or email_source_url is not null),
  -- "verified_public" requires both the email and where it was published.
  constraint founders_verified_email_complete check (
    email_status <> 'verified_public' or (public_email is not null and email_source_url is not null)
  ),
  -- "not_available" means there is no email stored.
  constraint founders_not_available_no_email check (
    email_status <> 'not_available' or public_email is null
  ),
  constraint founders_verified_has_date check (record_type <> 'verified' or last_verified_at is not null)
);

create index founders_startup_idx on public.founders (startup_id);
create index founders_name_trgm_idx on public.founders using gin (full_name extensions.gin_trgm_ops);

create trigger founders_updated_at before update on public.founders
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Outreach CRM
-- ---------------------------------------------------------------------------
create table public.outreach (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  founder_id uuid not null references public.founders (id) on delete cascade,
  status public.outreach_status not null default 'discovered',
  sent_via public.send_mode,
  sent_at timestamptz,
  replied_at timestamptz,
  notes text check (char_length(notes) <= 5000),
  follow_up_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, founder_id),
  -- "Sent" must always say how it was sent, so the UI can never show an unlabelled send.
  constraint outreach_sent_is_labelled check (
    status not in ('sent', 'replied', 'follow_up') or sent_via is not null
  )
);

create index outreach_user_status_idx on public.outreach (user_id, status);
create index outreach_user_followup_idx on public.outreach (user_id, follow_up_at) where follow_up_at is not null;
create index outreach_founder_idx on public.outreach (founder_id);

create trigger outreach_updated_at before update on public.outreach
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Email drafts
-- ---------------------------------------------------------------------------
create table public.email_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  outreach_id uuid not null references public.outreach (id) on delete cascade,
  subject text not null check (char_length(subject) between 1 and 200),
  body text not null check (char_length(body) between 1 and 5000),
  word_count integer not null check (word_count between 1 and 1000),
  generator text not null check (char_length(generator) <= 80), -- e.g. 'template', 'ollama:qwen2.5:7b', 'manual'
  facts_used jsonb not null default '[]'::jsonb check (jsonb_typeof(facts_used) = 'array'),
  match_snapshot jsonb,
  version integer not null default 1 check (version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (outreach_id, version)
);

create index email_drafts_user_idx on public.email_drafts (user_id, created_at desc);
create index email_drafts_outreach_idx on public.email_drafts (outreach_id, version desc);

create trigger email_drafts_updated_at before update on public.email_drafts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Email send log (test-to-self / simulated only)
-- ---------------------------------------------------------------------------
create table public.email_sends (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  draft_id uuid not null references public.email_drafts (id) on delete cascade,
  mode public.send_mode not null check (mode in ('test_to_self', 'simulated')),
  recipient text,
  provider_message_id text,
  status text not null check (status in ('succeeded', 'failed')),
  error text,
  created_at timestamptz not null default now(),
  constraint email_sends_test_has_recipient check (mode <> 'test_to_self' or recipient is not null),
  constraint email_sends_simulated_no_recipient check (mode <> 'simulated' or recipient is null)
);

create index email_sends_user_idx on public.email_sends (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Activity log (status history, feeds analytics + timeline)
-- ---------------------------------------------------------------------------
create table public.activity_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  outreach_id uuid references public.outreach (id) on delete cascade,
  type text not null check (type in ('status_changed', 'outreach_created', 'draft_saved', 'email_sent', 'note_added')),
  from_status public.outreach_status,
  to_status public.outreach_status,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index activity_events_user_idx on public.activity_events (user_id, created_at desc);

create or replace function public.log_outreach_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.activity_events (user_id, outreach_id, type, to_status)
    values (new.user_id, new.id, 'outreach_created', new.status);
  elsif new.status is distinct from old.status then
    insert into public.activity_events (user_id, outreach_id, type, from_status, to_status, meta)
    values (new.user_id, new.id, 'status_changed', old.status, new.status,
            jsonb_build_object('sent_via', new.sent_via));
  end if;
  return new;
end;
$$;

create trigger outreach_activity after insert or update of status on public.outreach
  for each row execute function public.log_outreach_activity();
