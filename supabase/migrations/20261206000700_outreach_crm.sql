-- Phase 5/6: AI drafts, test-send-to-self and CRM activity history.
--
-- 1. Send logs are written only by the server (service role) after a send really
--    happened, so a user cannot record a "succeeded" send through the API.
-- 2. "email_sent" activity is likewise server-only; other activity rows must point
--    at the user's own outreach.
-- 3. New activity types for follow-up dates.
-- 4. The send log records which provider delivered the message.

-- ---------------------------------------------------------------- email_sends
alter table public.email_sends
  add column provider text check (char_length(provider) between 1 and 40);

-- A real test send always says who delivered it.
alter table public.email_sends
  add constraint email_sends_test_has_provider check (mode <> 'test_to_self' or provider is not null);

drop policy "sends: insert own" on public.email_sends;
revoke insert on public.email_sends from anon, authenticated;

-- ---------------------------------------------------------------- activity_events
alter table public.activity_events drop constraint activity_events_type_check;
alter table public.activity_events
  add constraint activity_events_type_check check (
    type in ('status_changed', 'outreach_created', 'draft_saved', 'email_sent', 'note_added', 'follow_up_set')
  );

drop policy "activity: insert own" on public.activity_events;
create policy "activity: insert own" on public.activity_events
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    -- Sends are logged by the server after delivery, never by the client.
    and type <> 'email_sent'
    and (
      outreach_id is null
      or exists (select 1 from public.outreach o where o.id = outreach_id and o.user_id = (select auth.uid()))
    )
  );

create index activity_events_outreach_idx on public.activity_events (outreach_id, created_at desc);
