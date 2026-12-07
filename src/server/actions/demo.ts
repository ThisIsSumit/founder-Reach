"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resetDemoData } from "@/lib/demo/demo-data";
import type { ActionResult } from "@/lib/types";

/** Restores the shared demo account. Only callable by a user whose profile is flagged is_demo. */
export async function resetDemo(): Promise<ActionResult> {
  const { user, profile } = await requireProfile();
  if (!profile.is_demo) return { ok: false, error: "Only the demo account can be reset." };
  try {
    const admin = createAdminClient();
    if (profile.resume_path) await admin.storage.from("resumes").remove([profile.resume_path]);
    await resetDemoData(admin, user.id);
  } catch (e) {
    return { ok: false, error: `Reset failed: ${e instanceof Error ? e.message : "unknown error"}` };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Demo data restored" };
}
