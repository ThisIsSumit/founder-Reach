import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { publicEnv } from "@/lib/env";
import { authCookieName, serverSupabaseUrl } from "@/lib/supabase/cookie-name";
import type { Database } from "@/types/database";

/** Supabase client bound to the current request's auth cookies (RLS applies). */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    serverSupabaseUrl(publicEnv.NEXT_PUBLIC_SUPABASE_URL),
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookieOptions: { name: authCookieName(publicEnv.NEXT_PUBLIC_SUPABASE_URL) },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Called from a Server Component: cookies are read-only there.
            // The proxy refreshes the session, so this is safe to ignore.
          }
        },
      },
    },
  );
}
