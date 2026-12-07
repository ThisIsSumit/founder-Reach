"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildTestMail, getMailer, MAIL_FROM, mailerUnavailableReason } from "@/lib/mail";
import { serverEnv } from "@/lib/server-env";
import type { ActionResult } from "@/lib/types";

type DraftRow = {
  id: string;
  version: number;
  subject: string;
  body: string;
  outreach_id: string;
  outreach: { founder: { full_name: string; startup: { name: string } | null } | null } | null;
};

/**
 * Sends a copy of one saved draft to the signed-in user's OWN address, using the
 * configured test provider. The founder never receives anything, and the outreach
 * status is not changed: a test is not a send.
 */
export async function sendTestToSelf(input: { draftId: string }): Promise<ActionResult<{ recipient: string; provider: string; inboxUrl: string | null }>> {
  const user = await requireUser();
  const parsed = z.object({ draftId: z.uuid() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid draft." };
  // The recipient comes from the verified session, never from the request.
  const recipient = user.email;
  if (!recipient) return { ok: false, error: "Your account has no email address to send a test to." };

  const mailer = getMailer();
  if (!mailer) return { ok: false, error: mailerUnavailableReason() ?? "Test sending is not configured." };

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    return { ok: false, error: "Test sending needs SUPABASE_SERVICE_ROLE_KEY on the server to record the send." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("email_drafts")
    .select("id, version, subject, body, outreach_id, outreach:outreach(founder:founders(full_name, startup:startups(name)))")
    .eq("id", parsed.data.draftId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) return { ok: false, error: `Could not load draft: ${error.message}` };
  const draft = data as unknown as DraftRow | null;
  if (!draft) return { ok: false, error: "Draft not found. Save the draft first." };

  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const recent = await supabase
    .from("email_sends")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("mode", "test_to_self")
    .gte("created_at", since);
  if (recent.error) return { ok: false, error: recent.error.message };
  if ((recent.count ?? 0) >= serverEnv.TEST_SEND_HOURLY_LIMIT) {
    return { ok: false, error: `You've sent ${recent.count} test emails in the last hour. Try again later.` };
  }

  const founderName = draft.outreach?.founder?.full_name ?? "the founder";
  const companyName = draft.outreach?.founder?.startup?.name ?? "their company";
  const mail = buildTestMail({ subject: draft.subject, body: draft.body, founderName, companyName, version: draft.version });
  const res = await mailer.send({ to: recipient, from: MAIL_FROM(), ...mail });

  // Record the attempt either way; only the server can write this log.
  const log = await admin.from("email_sends").insert({
    user_id: user.id,
    draft_id: draft.id,
    mode: "test_to_self",
    recipient,
    provider: mailer.name,
    provider_message_id: res.ok ? res.messageId : null,
    status: res.ok ? "succeeded" : "failed",
    error: res.ok ? null : res.error.slice(0, 500),
  });
  if (log.error) console.error("[send] could not record test send:", log.error.message);

  if (!res.ok) {
    // The failed attempt was logged; refresh so the composer shows it.
    revalidatePath("/compose", "layout");
    return { ok: false, error: `Test email was not sent: ${res.error}` };
  }

  const event = await admin.from("activity_events").insert({
    user_id: user.id,
    outreach_id: draft.outreach_id,
    type: "email_sent",
    meta: { mode: "test_to_self", provider: mailer.name, draft_version: draft.version, message_id: res.messageId },
  });
  if (event.error) console.error("[send] could not log activity:", event.error.message);

  revalidatePath("/compose", "layout");
  revalidatePath("/dashboard");
  revalidatePath("/pipeline");
  const warn = log.error || event.error ? " (sent, but the history could not be updated)" : "";
  return {
    ok: true,
    data: { recipient, provider: mailer.label, inboxUrl: mailer.inboxUrl },
    message: `Test sent to ${recipient} via ${mailer.name === "mailpit" ? "Mailpit" : mailer.label}. ${founderName} did not receive anything.${warn}`,
  };
}
