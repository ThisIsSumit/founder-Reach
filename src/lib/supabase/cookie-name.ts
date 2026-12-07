/**
 * The auth cookie name supabase-js derives from a project URL
 * (`sb-<first hostname label>-auth-token`), computed from the PUBLIC URL.
 *
 * Server clients pass it explicitly so they can reach Supabase at a different,
 * internal address (SUPABASE_INTERNAL_URL, e.g. from inside a Docker container)
 * and still read the session cookie the browser wrote. Without an internal URL
 * this equals the library default, so nothing changes.
 */
export function authCookieName(publicSupabaseUrl: string): string {
  return `sb-${new URL(publicSupabaseUrl).hostname.split(".")[0]}-auth-token`;
}

/** Where the server reaches Supabase: the internal URL when set, else the public one. */
export function serverSupabaseUrl(publicSupabaseUrl: string): string {
  return process.env.SUPABASE_INTERNAL_URL || publicSupabaseUrl;
}
