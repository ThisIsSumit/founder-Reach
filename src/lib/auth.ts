import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

/** Validated current user (server round-trip to Supabase Auth), memoised per request. */
export const getUser = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
});

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

export const getProfile = cache(async (): Promise<Profile | null> => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (error) throw new Error(`Could not load profile: ${error.message}`);
  return (data as Profile | null) ?? null;
});

export async function requireProfile() {
  const user = await requireUser();
  const profile = await getProfile();
  if (!profile) {
    // The auth trigger creates a profile row; a missing row means data corruption.
    throw new Error("Profile row missing for the signed-in user.");
  }
  return { user, profile };
}
