import "server-only";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import type { OutreachStatus } from "@/lib/constants";
import type { ActivityEvent, EmailDraft, Founder, Outreach, Startup } from "@/lib/types";
import type { Database } from "@/types/database";

type EmailSend = Database["public"]["Tables"]["email_sends"]["Row"];

export type OutreachRow = Outreach & {
  founder: Founder & { startup: Startup };
  drafts: Pick<EmailDraft, "id" | "version" | "subject" | "updated_at">[];
};

export async function listOutreach(status?: OutreachStatus): Promise<OutreachRow[]> {
  const user = await requireUser();
  const supabase = await createClient();
  let query = supabase
    .from("outreach")
    .select("*, founder:founders(*, startup:startups(*)), drafts:email_drafts(id, version, subject, updated_at)")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });
  if (status) query = query.eq("status", status);
  const { data, error } = await query;
  if (error) throw new Error(`Could not load outreach: ${error.message}`);
  return (data ?? []) as unknown as OutreachRow[];
}

export async function getOutreachForFounder(founderId: string): Promise<Outreach | null> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("outreach")
    .select("*")
    .eq("user_id", user.id)
    .eq("founder_id", founderId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function getDraftsForOutreach(outreachId: string): Promise<EmailDraft[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("email_drafts")
    .select("*")
    .eq("user_id", user.id)
    .eq("outreach_id", outreachId)
    .order("version", { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export type TestSend = Pick<EmailSend, "id" | "draft_id" | "status" | "provider" | "recipient" | "error" | "created_at">;

/** Activity history for one outreach item, newest first (own rows only). */
export async function getActivityForOutreach(outreachId: string, limit = 50): Promise<ActivityEvent[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activity_events")
    .select("*")
    .eq("user_id", user.id)
    .eq("outreach_id", outreachId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load activity: ${error.message}`);
  return data ?? [];
}

/** Test sends for the given drafts, newest first. */
export async function getTestSends(draftIds: string[]): Promise<TestSend[]> {
  if (!draftIds.length) return [];
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("email_sends")
    .select("id, draft_id, status, provider, recipient, error, created_at")
    .eq("user_id", user.id)
    .eq("mode", "test_to_self")
    .in("draft_id", draftIds)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Could not load test sends: ${error.message}`);
  return data ?? [];
}
