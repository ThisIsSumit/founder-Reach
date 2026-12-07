import "server-only";
import { subDays, format } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { OUTREACH_STATUSES, type OutreachStatus } from "@/lib/constants";

export type DashboardStats = {
  discovered: number; // startups the user has saved at least one founder from
  shortlisted: number;
  drafts: number;
  emailsTested: number;
  responses: number;
  pipeline: { status: OutreachStatus; label: string; count: number }[];
  activity: { date: string; events: number }[];
  followUpsDue: { id: string; founderId: string; founderName: string; company: string; followUpAt: string }[];
};

/** All numbers are computed from the signed-in user's own rows — nothing is estimated. */
export async function getDashboardStats(): Promise<DashboardStats> {
  const user = await requireUser();
  const supabase = await createClient();
  const since = subDays(new Date(), 13);
  since.setHours(0, 0, 0, 0);

  const [outreach, drafts, sends, events] = await Promise.all([
    supabase
      .from("outreach")
      .select("id, status, follow_up_at, founder:founders(id, full_name, startup_id, startup:startups(name))")
      .eq("user_id", user.id),
    supabase.from("email_drafts").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase
      .from("email_sends")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      // Only real deliveries to the user's own inbox count as "tested".
      // Simulated sends are demo labels, not emails.
      .eq("mode", "test_to_self")
      .eq("status", "succeeded"),
    supabase
      .from("activity_events")
      .select("created_at")
      .eq("user_id", user.id)
      .gte("created_at", since.toISOString()),
  ]);

  for (const r of [outreach, drafts, sends, events]) if (r.error) throw new Error(r.error.message);

  type Row = {
    id: string;
    status: OutreachStatus;
    follow_up_at: string | null;
    founder: { id: string; full_name: string; startup_id: string; startup: { name: string } | null } | null;
  };
  const rows = (outreach.data ?? []) as unknown as Row[];

  const counts = new Map<OutreachStatus, number>();
  for (const r of rows) counts.set(r.status, (counts.get(r.status) ?? 0) + 1);

  const reachedShortlist: OutreachStatus[] = ["shortlisted", "draft", "ready_to_send", "sent", "replied", "follow_up"];

  const days = new Map<string, number>();
  for (let i = 0; i < 14; i++) days.set(format(subDays(new Date(), 13 - i), "yyyy-MM-dd"), 0);
  for (const e of events.data ?? []) {
    const key = format(new Date(e.created_at), "yyyy-MM-dd");
    if (days.has(key)) days.set(key, (days.get(key) ?? 0) + 1);
  }

  const today = format(new Date(), "yyyy-MM-dd");

  return {
    discovered: new Set(rows.map((r) => r.founder?.startup_id).filter(Boolean)).size,
    shortlisted: rows.filter((r) => reachedShortlist.includes(r.status)).length,
    drafts: drafts.count ?? 0,
    emailsTested: sends.count ?? 0,
    responses: counts.get("replied") ?? 0,
    pipeline: OUTREACH_STATUSES.map((s) => ({ status: s.value, label: s.label, count: counts.get(s.value) ?? 0 })),
    activity: Array.from(days, ([date, n]) => ({ date, events: n })),
    followUpsDue: rows
      .filter((r) => r.follow_up_at && r.follow_up_at <= today && r.status !== "closed")
      .map((r) => ({
        id: r.id,
        founderId: r.founder?.id ?? "",
        founderName: r.founder?.full_name ?? "Unknown",
        company: r.founder?.startup?.name ?? "",
        followUpAt: r.follow_up_at!,
      })),
  };
}
