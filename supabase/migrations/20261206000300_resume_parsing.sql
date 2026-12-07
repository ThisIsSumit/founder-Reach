-- Store the structured, evidence-backed resume parse so the user can review
-- what was extracted (and where it came from) before applying it.

alter table public.profiles
  add column resume_filename text check (char_length(resume_filename) <= 200),
  add column resume_parsed jsonb check (resume_parsed is null or jsonb_typeof(resume_parsed) = 'object'),
  add column resume_parsed_at timestamptz,
  add column resume_applied_at timestamptz;

-- Parsed data must not outlive the resume it came from.
alter table public.profiles
  add constraint profiles_parsed_requires_text check (resume_parsed is null or resume_text is not null);

grant update (resume_filename, resume_parsed, resume_parsed_at, resume_applied_at) on public.profiles to authenticated;

comment on column public.profiles.resume_parsed is
  'Output of the resume parser: values + the resume line each came from. Only values found verbatim in resume_text are kept.';
