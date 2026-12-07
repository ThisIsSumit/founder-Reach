"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireProfile, requireUser } from "@/lib/auth";
import { sameValue } from "@/lib/equal";
import { basicsSchema, preferencesSchema, skillsSchema } from "@/lib/validation/profile";
import { extractPdfText, MAX_RESUME_BYTES } from "@/lib/resume/extract";
import { parseResume } from "@/lib/resume/parse";
import { refineWithAI } from "@/lib/resume/ai-refine";
import { parsedResumeSchema, type ParsedResume } from "@/lib/resume/types";
import { buildProfilePatch } from "@/lib/resume/apply";
import { getAIProvider } from "@/lib/ai";
import type { ActionResult, Profile } from "@/lib/types";
import type { Database, Json } from "@/types/database";

type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];

function invalid(error: z.ZodError): ActionResult {
  return {
    ok: false,
    error: "Some fields need attention.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[]>,
  };
}

async function updateOwnProfile(userId: string, patch: ProfileUpdate): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").update(patch).eq("id", userId).select("id");
  if (error) return { ok: false, error: `Could not save: ${error.message}` };
  // RLS filters silently: zero rows updated means nothing was saved.
  if (!data || data.length === 0) return { ok: false, error: "Nothing was saved (profile not found)." };
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved" };
}

/**
 * Provenance: mark a field "user" only when the user actually changed it, so
 * values that came from the resume keep their "resume" label until edited.
 */
function markChangedFields(profile: Profile, next: Record<string, unknown>, fields: string[]) {
  const sources = { ...profile.field_sources };
  const current = profile as unknown as Record<string, unknown>;
  for (const f of fields) {
    if (!sameValue(current[f], next[f])) sources[f] = "user";
  }
  return sources;
}

export async function saveBasics(input: unknown, opts?: { advance?: boolean }): Promise<ActionResult> {
  const { user, profile } = await requireProfile();
  const parsed = basicsSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return updateOwnProfile(user.id, {
    ...parsed.data,
    field_sources: markChangedFields(profile, parsed.data, [
      "full_name", "headline", "location", "linkedin_url", "github_url", "portfolio_url", "education", "experience",
    ]),
    ...(opts?.advance ? { onboarding_step: Math.max(profile.onboarding_step, 2) } : {}),
  });
}

export async function saveSkills(input: unknown, opts?: { advance?: boolean }): Promise<ActionResult> {
  const { user, profile } = await requireProfile();
  const parsed = skillsSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return updateOwnProfile(user.id, {
    ...parsed.data,
    field_sources: markChangedFields(profile, parsed.data, ["skills", "projects", "achievements", "interests"]),
    ...(opts?.advance ? { onboarding_step: Math.max(profile.onboarding_step, 3) } : {}),
  });
}

export async function savePreferences(input: unknown, opts?: { complete?: boolean }): Promise<ActionResult> {
  const { user, profile } = await requireProfile();
  const parsed = preferencesSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return updateOwnProfile(user.id, {
    ...(parsed.data as ProfileUpdate),
    ...(opts?.complete
      ? { onboarding_step: 4, onboarding_completed_at: profile.onboarding_completed_at ?? new Date().toISOString() }
      : {}),
  });
}

export async function skipResumeStep(): Promise<ActionResult> {
  const { user, profile } = await requireProfile();
  return updateOwnProfile(user.id, { onboarding_step: Math.max(profile.onboarding_step, 1) });
}

/** Rules parser, then (only if a local model is running) an AI pass for empty sections. */
async function parseWithOptionalAI(text: string): Promise<{ parsed: ParsedResume; usedAI: boolean }> {
  const base = parseResume(text);
  const provider = await getAIProvider();
  if (!provider) return { parsed: base, usedAI: false };
  const refined = await refineWithAI(provider, text, base);
  if (refined.note) refined.parsed.warnings.push(refined.note);
  return { parsed: refined.parsed, usedAI: refined.usedAI };
}

export type UploadSummary = { pages: number; characters: number; found: number; usedAI: boolean };

function countFound(p: ParsedResume) {
  const contact = Object.values(p.contact).filter(Boolean).length;
  return contact + p.education.length + p.experience.length + p.projects.length + p.skills.length + p.achievements.length + p.interests.length;
}

/**
 * Upload → validate → extract text → parse into evidence-backed fields → store.
 * Nothing is written into profile fields here; the user reviews and applies.
 */
export async function uploadResume(formData: FormData): Promise<ActionResult<UploadSummary>> {
  const user = await requireUser();
  const file = formData.get("resume");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a PDF file to upload." };
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    return { ok: false, error: "Only PDF resumes are supported." };
  }
  if (file.size > MAX_RESUME_BYTES) return { ok: false, error: "The PDF must be 5 MB or smaller." };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const extracted = await extractPdfText(bytes);
  if (!extracted.ok) return { ok: false, error: extracted.error };

  const { parsed, usedAI } = await parseWithOptionalAI(extracted.text);

  const supabase = await createClient();
  const path = `${user.id}/resume.pdf`;
  const { error: uploadError } = await supabase.storage
    .from("resumes")
    .upload(path, bytes, { contentType: "application/pdf", upsert: true });
  if (uploadError) return { ok: false, error: `Upload failed: ${uploadError.message}` };

  const { profile } = await requireProfile();
  const now = new Date().toISOString();
  const saved = await updateOwnProfile(user.id, {
    resume_path: path,
    resume_filename: file.name.slice(0, 200),
    resume_text: extracted.text,
    resume_uploaded_at: now,
    resume_parsed: parsed as unknown as Json,
    resume_parsed_at: now,
    resume_applied_at: null,
    onboarding_step: Math.max(profile.onboarding_step, 1),
  });
  if (!saved.ok) return saved;
  const found = countFound(parsed);
  return {
    ok: true,
    data: { pages: extracted.pages, characters: extracted.text.length, found, usedAI },
    message: `Read ${extracted.pages} page(s) and found ${found} item(s) to review.`,
  };
}

/** Re-run the parser on the stored resume text (e.g. after a parser update). */
export async function reparseResume(): Promise<ActionResult<{ found: number }>> {
  const { user, profile } = await requireProfile();
  if (!profile.resume_text) return { ok: false, error: "Upload a resume first." };
  const { parsed } = await parseWithOptionalAI(profile.resume_text);
  const saved = await updateOwnProfile(user.id, {
    resume_parsed: parsed as unknown as Json,
    resume_parsed_at: new Date().toISOString(),
  });
  if (!saved.ok) return saved;
  return { ok: true, data: { found: countFound(parsed) }, message: "Resume re-parsed" };
}

/**
 * Apply the user's selected items. The parsed data is re-read from the
 * database — the client only sends WHICH items to apply, never their values,
 * so a tampered request cannot inject unparsed content.
 */
export async function applyParsedResume(selection: string[]): Promise<ActionResult<{ added: number }>> {
  const { user, profile } = await requireProfile();
  const sel = z.array(z.string().regex(/^(contact\.[a-z_]+|(education|experience|projects|skills|achievements|interests)\.\d{1,2})$/)).max(250).safeParse(selection);
  if (!sel.success) return { ok: false, error: "Invalid selection." };

  const stored = parsedResumeSchema.safeParse(profile.resume_parsed);
  if (!stored.success) return { ok: false, error: "No parsed resume found. Upload your resume again." };

  const { patch, added } = buildProfilePatch(profile, stored.data, sel.data);
  const saved = await updateOwnProfile(user.id, {
    ...(patch as ProfileUpdate),
    resume_applied_at: new Date().toISOString(),
    onboarding_step: Math.max(profile.onboarding_step, 1),
  });
  if (!saved.ok) return saved;
  return {
    ok: true,
    data: { added },
    message: added === 0 ? "Nothing new to add — your profile already has these." : `Added ${added} item(s) to your profile.`,
  };
}

export async function removeResume(): Promise<ActionResult> {
  const { user, profile } = await requireProfile();
  if (profile.resume_path) {
    const supabase = await createClient();
    const { error } = await supabase.storage.from("resumes").remove([profile.resume_path]);
    if (error) return { ok: false, error: `Could not delete the file: ${error.message}` };
  }
  // Profile fields already applied stay (the user owns them); the raw file, text and parse are removed.
  return updateOwnProfile(user.id, {
    resume_path: null,
    resume_filename: null,
    resume_text: null,
    resume_uploaded_at: null,
    resume_parsed: null,
    resume_parsed_at: null,
    resume_applied_at: null,
  });
}
