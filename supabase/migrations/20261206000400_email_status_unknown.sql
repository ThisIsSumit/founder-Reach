-- "unknown"  : nobody has checked public sources for this person's email yet.
-- "not_available" now means: checked, and no email is published (see contact_* columns).
-- Kept in its own migration: a new enum value cannot be used in the transaction that adds it.
alter type public.email_status add value if not exists 'unknown' before 'verified_public';
