"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { OUTREACH_STATUSES, SENT_STATUSES, type OutreachStatus } from "@/lib/constants";
import type { ActionResult } from "@/lib/types";

const statusEnum = z.enum(OUTREACH_STATUSES.map((s) => s.value) as [OutreachStatus, ...OutreachStatus[]]);

function revalidateCrm() {
  revalidatePath("/pipeline");
  revalidatePath("/dashboard");
  revalidatePath("/compose", "layout");
  revalidatePath("/founders/[id]", "page");
  revalidatePath("/discover", "layout");
}

export async function addToOutreach(input: {
  founderId: string;
  status?: "discovered" | "shortlisted";
}): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser();
  const parsed = z
    .object({ founderId: z.uuid(), status: z.enum(["discovered", "shortlisted"]).default("shortlisted") })
    .safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid founder." };

  const supabase = await createClient();
  const { data: existing, error: findError } = await supabase
    .from("outreach")
    .select("id, status")
    .eq("user_id", user.id)
    .eq("founder_id", parsed.data.founderId)
    .maybeSingle();
  if (findError) return { ok: false, error: findError.message };
  if (existing) return { ok: true, data: { id: existing.id }, message: "Already in your pipeline" };

  const { data, error } = await supabase
    .from("outreach")
    .insert({ user_id: user.id, founder_id: parsed.data.founderId, status: parsed.data.status })
    .select("id")
    .single();
  if (error) return { ok: false, error: `Could not add to pipeline: ${error.message}` };
  revalidateCrm();
  return { ok: true, data: { id: data.id }, message: "Added to your pipeline" };
}

const updateSchema = z
  .object({
    id: z.uuid(),
    status: statusEnum.optional(),
    // test_to_self can only be set by the real send action, never from a form.
    sentVia: z.enum(["simulated", "manual_external"]).optional(),
    notes: z.string().max(5000).optional(),
    followUpAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
  })
  .refine((v) => Object.keys(v).length > 1, "Nothing to update");

export async function updateOutreach(input: z.input<typeof updateSchema>): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid update" };
  const { id, status, sentVia, notes, followUpAt } = parsed.data;

  const supabase = await createClient();
  const { data: current, error: loadError } = await supabase
    .from("outreach")
    .select("status, sent_via, notes, follow_up_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (loadError) return { ok: false, error: loadError.message };
  if (!current) return { ok: false, error: "Outreach item not found." };

  const patch: {
    status?: OutreachStatus;
    sent_via?: "simulated" | "manual_external" | "test_to_self" | null;
    sent_at?: string | null;
    replied_at?: string | null;
    notes?: string;
    follow_up_at?: string | null;
  } = {};

  if (status && status !== current.status) {
    const needsSendLabel = SENT_STATUSES.includes(status);
    if (needsSendLabel && !current.sent_via && !sentVia) {
      return {
        ok: false,
        error: "Choose how this was sent: “Simulated (demo)” or “I sent it myself”. FoundrReach does not email founders.",
      };
    }
    patch.status = status;
    if (status === "sent" && !current.sent_via) {
      patch.sent_via = sentVia;
      patch.sent_at = new Date().toISOString();
    }
    if (status === "replied") patch.replied_at = new Date().toISOString();
    // Moving back before "sent" clears the send label so the record stays truthful.
    if (!needsSendLabel && current.sent_via) {
      patch.sent_via = null;
      patch.sent_at = null;
      patch.replied_at = null;
    }
  }
  const notesChanged = notes !== undefined && notes !== (current.notes ?? "");
  const followUpChanged = followUpAt !== undefined && followUpAt !== current.follow_up_at;
  if (notesChanged) patch.notes = notes;
  if (followUpChanged) patch.follow_up_at = followUpAt;

  if (Object.keys(patch).length === 0) return { ok: true, message: "No changes" };

  const { data, error } = await supabase.from("outreach").update(patch).eq("id", id).eq("user_id", user.id).select("id");
  if (error) return { ok: false, error: `Could not update: ${error.message}` };
  if (!data?.length) return { ok: false, error: "Nothing was updated." };

  // Status changes are logged by a database trigger; notes and follow-ups are logged here.
  const events = [
    ...(notesChanged ? [{ type: "note_added", meta: { chars: notes.length, cleared: notes.length === 0 } }] : []),
    ...(followUpChanged ? [{ type: "follow_up_set", meta: { follow_up_at: followUpAt } }] : []),
  ].map((e) => ({ ...e, user_id: user.id, outreach_id: id }));
  let warn = "";
  if (events.length) {
    const { error: logError } = await supabase.from("activity_events").insert(events);
    if (logError) {
      console.error("[outreach] activity log failed:", logError.message);
      warn = " (history not updated)";
    }
  }
  revalidateCrm();
  return { ok: true, message: `${notesChanged ? "Notes saved" : followUpChanged ? (followUpAt ? "Follow-up date set" : "Follow-up cleared") : "Updated"}${warn}` };
}

export async function removeOutreach(id: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Invalid id" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("outreach").delete().eq("id", id).eq("user_id", user.id).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "Item not found." };
  revalidateCrm();
  return { ok: true, message: "Removed from pipeline" };
}
