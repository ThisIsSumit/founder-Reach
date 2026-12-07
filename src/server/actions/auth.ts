"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isDemoConfigured, serverEnv } from "@/lib/server-env";
import { publicEnv } from "@/lib/env";
import { safeNext } from "@/lib/redirect";
import type { ActionResult } from "@/lib/types";

const credentialsSchema = z.object({
  email: z.email("Enter a valid email").max(200),
  password: z.string().min(8, "Use at least 8 characters").max(72),
});

const signupSchema = credentialsSchema.extend({
  full_name: z.string().trim().min(2, "Enter your name").max(120),
});


export async function signIn(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { ok: false, error: error.message === "Invalid login credentials" ? "Incorrect email or password." : error.message };
  redirect(safeNext(formData.get("next"), "/dashboard"));
}

export async function signUp(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = signupSchema.safeParse({
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.full_name },
      emailRedirectTo: `${publicEnv.NEXT_PUBLIC_SITE_URL}/auth/confirm?next=/onboarding`,
    },
  });
  if (error) return { ok: false, error: error.message };
  if (!data.session) {
    // Email confirmation is enabled on this Supabase project.
    return { ok: true, message: "Check your inbox to confirm your email, then sign in." };
  }
  redirect("/onboarding");
}

export async function signInAsDemo(): Promise<ActionResult> {
  if (!isDemoConfigured) {
    return { ok: false, error: "Demo account is not configured. Run `pnpm db:seed` and set DEMO_USER_* env vars." };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: serverEnv.DEMO_USER_EMAIL!,
    password: serverEnv.DEMO_USER_PASSWORD!,
  });
  if (error) return { ok: false, error: `Demo sign-in failed: ${error.message}. Has the seed script been run?` };
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
