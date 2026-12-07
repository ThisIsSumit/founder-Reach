-- Field-level evidence and contact provenance for the researched catalog.
--
-- evidence: [{ "field": text, "claim": text, "source_url": text, "excerpt": text,
--              "verified": bool, "checked_at": date, "reason": text }]
-- "verified" is set by scripts/catalog-verify.ts, which re-fetches the source page and
-- checks that the excerpt appears in it. The importer only stores a field value when at
-- least one of its excerpts was found.

alter table public.startups
  add column legal_name text check (char_length(legal_name) <= 200),
  add column evidence jsonb not null default '[]'::jsonb check (jsonb_typeof(evidence) = 'array');

alter table public.founders
  add column evidence jsonb not null default '[]'::jsonb check (jsonb_typeof(evidence) = 'array'),
  add column linkedin_source_url text check (linkedin_source_url ~* '^https?://'),
  add column website_url text check (website_url ~* '^https?://'),
  add column website_source_url text check (website_source_url ~* '^https?://'),
  -- Which public pages were checked for a published email, and when.
  add column contact_checked_at date,
  add column contact_sources_checked text[] not null default '{}',
  alter column email_status set default 'unknown';

-- A profile link is only stored together with the page that links to it (sample records exempt).
alter table public.founders
  add constraint founders_linkedin_needs_source
    check (linkedin_url is null or linkedin_source_url is not null or record_type = 'sample'),
  add constraint founders_website_needs_source
    check (website_url is null or website_source_url is not null),
  -- "No public email" is a claim about a search, so it must say what was searched and when.
  add constraint founders_not_available_was_checked
    check (email_status <> 'not_available' or record_type = 'sample'
           or (contact_checked_at is not null and cardinality(contact_sources_checked) >= 1)),
  add constraint founders_unique_per_startup unique (startup_id, full_name);
