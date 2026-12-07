"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { countWords } from "@/lib/text";
import { loadEmailContext } from "@/lib/data/email";
import type { ActionResult } from "@/lib/types";
import type { Json } from "@/types/database";

const draftSchema = z.object({
  founderId: z.uuid(),
  subject: z.string().trim().min(3, "Add a subject line").max(200),
  body: z.string().trim().min(20, "The email body is too short").max(5000),
  markReady: z.boolean().default(false),
  /** Set when the text started from a generated draft. */
  origin: z
    .object({
      generator: z.string().regex(/^(template:[\w.-]+|(gemini|ollama):[\w.:/-]+)$/).max(70),
      facts: z.array(z.object({ id: z.string().regex(/^[UFCM]\d{1,3}$/), text: z.string().max(2000) })).max(60),
      edited: z.boolean(),
    })
    .optional(),
});

/**
 * Saves the editor content as a new draft version. Drafts written by hand have
 * generator "manual"; drafts that started from a generator keep its name (plus
 * "+edited" when the user changed the text) and the facts it used, re-checked
 * against the server-side fact sheet so the record can't claim facts that don't exist.
 */
export async function saveDraft(input: z.input<typeof draftSchema>): Promise<ActionResult<{ version: number }>> {
  const user = await requireUser();
  const parsed = draftSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid draft",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
    };
  }
  const { founderId, subject, body, markReady, origin } = parsed.data;
  const supabase = await createClient();

  // Ensure an outreach row exists (creating it moves the founder into the pipeline).
  const found = await supabase
    .from("outreach")
    .select("id, status")
    .eq("user_id", user.id)
    .eq("founder_id", founderId)
    .maybeSingle();
  if (found.error) return { ok: false, error: found.error.message };
  let outreach = found.data;
  if (!outreach) {
    const inserted = await supabase
      .from("outreach")
      .insert({ user_id: user.id, founder_id: founderId, status: "draft" })
      .select("id, status")
      .single();
    if (inserted.error) return { ok: false, error: `Could not create pipeline entry: ${inserted.error.message}` };
    outreach = inserted.data;
  }

  const { data: latest, error: latestError } = await supabase
    .from("email_drafts")
    .select("version")
    .eq("outreach_id", outreach.id)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (latestError) return { ok: false, error: latestError.message };
  const version = (latest?.version ?? 0) + 1;

  // The match the user saw when writing, read from their own saved snapshot (never from the client).
  const { data: snapshot, error: snapshotError } = await supabase
    .from("matches")
    .select("score, confidence, coverage, reasons, algorithm_version, computed_at")
    .eq("user_id", user.id)
    .eq("founder_id", founderId)
    .maybeSingle();
  if (snapshotError) return { ok: false, error: `Could not read match snapshot: ${snapshotError.message}` };

  let generator = "manual";
  let factsUsed: Json[] = [];
  if (origin) {
    const loaded = await loadEmailContext(founderId);
    if (!loaded) return { ok: false, error: "Founder not found." };
    const claimed = new Map(origin.facts.map((f) => [f.id, f.text]));
    factsUsed = loaded.ctx.facts.filter((f) => claimed.get(f.id) === f.text) as unknown as Json[];
    generator = `${origin.generator}${origin.edited ? "+edited" : ""}`;
  }

  const { error: insertError } = await supabase.from("email_drafts").insert({
    user_id: user.id,
    outreach_id: outreach.id,
    subject,
    body,
    word_count: countWords(body),
    generator,
    facts_used: factsUsed,
    match_snapshot: snapshot,
    version,
  });
  if (insertError) return { ok: false, error: `Could not save draft: ${insertError.message}` };

  const { error: activityError } = await supabase.from("activity_events").insert({
    user_id: user.id,
    outreach_id: outreach.id,
    type: "draft_saved",
    meta: { version, generator },
  });
  if (activityError) console.error("[drafts] activity log failed:", activityError.message);

  // Advance pipeline status only forward from early stages.
  const nextStatus = markReady ? "ready_to_send" : "draft";
  if (["discovered", "shortlisted", "draft"].includes(outreach.status) && outreach.status !== nextStatus) {
    const { error: statusError } = await supabase
      .from("outreach")
      .update({ status: nextStatus })
      .eq("id", outreach.id)
      .eq("user_id", user.id);
    if (statusError) return { ok: false, error: `Draft saved, but status update failed: ${statusError.message}` };
  }

  revalidatePath("/compose", "layout");
  revalidatePath("/pipeline");
  revalidatePath("/dashboard");
  return {
    ok: true,
    data: { version },
    message: activityError ? `Draft v${version} saved, but the activity log could not be updated` : `Draft v${version} saved`,
  };
}
