-- The private bucket for uploaded resumes. Locally it is also declared in
-- supabase/config.jsonc, but `supabase db push` does not create buckets from
-- config, so hosted projects need it here. Idempotent: it re-asserts the limits
-- if the bucket already exists. Access rules are in 20261206000200_rls.sql
-- (each user can only touch resumes/{their uid}/...).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 5242880, array['application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
