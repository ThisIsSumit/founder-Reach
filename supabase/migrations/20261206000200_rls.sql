-- Row Level Security: every table is locked down; users only see their own rows.
-- The startup/founder catalog is read-only for signed-in users and writable only
-- by the service role (seed script), which bypasses RLS.

alter table public.profiles enable row level security;
alter table public.startups enable row level security;
alter table public.founders enable row level security;
alter table public.outreach enable row level security;
alter table public.email_drafts enable row level security;
alter table public.email_sends enable row level security;
alter table public.activity_events enable row level security;

-- ---------------------------------------------------------------- profiles
create policy "profiles: read own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "profiles: update own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Rows are created by the auth trigger; users cannot insert or delete directly.
revoke insert, delete on public.profiles from anon, authenticated;
-- Users cannot flip is_demo, change ids or timestamps.
revoke update on public.profiles from anon, authenticated;
grant update (
  full_name, headline, location, linkedin_url, github_url, portfolio_url,
  education, experience, projects, skills, achievements, interests,
  target_roles, preferred_industries, preferred_stages, preferred_locations, preferred_company_sizes,
  resume_path, resume_text, resume_uploaded_at, field_sources,
  onboarding_step, onboarding_completed_at
) on public.profiles to authenticated;

-- ---------------------------------------------------------------- catalog
create policy "startups: signed-in read" on public.startups
  for select to authenticated using (true);
create policy "founders: signed-in read" on public.founders
  for select to authenticated using (true);

revoke insert, update, delete on public.startups from anon, authenticated;
revoke insert, update, delete on public.founders from anon, authenticated;

-- ---------------------------------------------------------------- outreach
create policy "outreach: read own" on public.outreach
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "outreach: insert own" on public.outreach
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "outreach: update own" on public.outreach
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "outreach: delete own" on public.outreach
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------- drafts
create policy "drafts: read own" on public.email_drafts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "drafts: insert own" on public.email_drafts
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.outreach o
      where o.id = outreach_id and o.user_id = (select auth.uid())
    )
  );
create policy "drafts: update own" on public.email_drafts
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "drafts: delete own" on public.email_drafts
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------- sends (append-only)
create policy "sends: read own" on public.email_sends
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "sends: insert own" on public.email_sends
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.email_drafts d
      where d.id = draft_id and d.user_id = (select auth.uid())
    )
  );
revoke update, delete on public.email_sends from anon, authenticated;

-- ---------------------------------------------------------------- activity (append-only)
create policy "activity: read own" on public.activity_events
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "activity: insert own" on public.activity_events
  for insert to authenticated with check ((select auth.uid()) = user_id);
revoke update, delete on public.activity_events from anon, authenticated;

-- ---------------------------------------------------------------- storage: resumes/{uid}/file.pdf
create policy "resumes: read own" on storage.objects
  for select to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "resumes: upload own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "resumes: update own" on storage.objects
  for update to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "resumes: delete own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);
