import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/server-env";
import { serverSupabaseUrl } from "@/lib/supabase/cookie-name";
import type { Database } from "@/types/database";

/**
 * Service-role client. Bypasses RLS — only use for narrowly scoped server tasks
 * (demo reset). Never pass its results to the client without filtering by user.
 */
export function createAdminClient() {
  if (!serverEnv.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  }
  return createClient<Database>(serverSupabaseUrl(publicEnv.NEXT_PUBLIC_SUPABASE_URL), serverEnv.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
