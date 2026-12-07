import { afterEach, describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { authCookieName, serverSupabaseUrl } from "@/lib/supabase/cookie-name";

/** The storage key supabase-js itself picks for a URL (what the browser client writes). */
function libraryDefaultKey(url: string): string {
  const client = createClient(url, "publishable-key-for-test", { auth: { persistSession: false } });
  return (client.auth as unknown as { storageKey: string }).storageKey;
}

describe("auth cookie name", () => {
  it.each(["http://127.0.0.1:54321", "https://abcdefghijklmnop.supabase.co", "http://localhost:54321"])(
    "matches the library default for %s, so existing sessions keep working",
    (url) => {
      expect(authCookieName(url)).toBe(libraryDefaultKey(url));
    },
  );

  it("comes from the public URL, not the internal one", () => {
    expect(authCookieName("http://127.0.0.1:54321")).toBe("sb-127-auth-token");
    expect(libraryDefaultKey("http://host.docker.internal:54321")).not.toBe(authCookieName("http://127.0.0.1:54321"));
  });
});

describe("server Supabase URL", () => {
  const saved = process.env.SUPABASE_INTERNAL_URL;
  afterEach(() => {
    if (saved === undefined) delete process.env.SUPABASE_INTERNAL_URL;
    else process.env.SUPABASE_INTERNAL_URL = saved;
  });

  it("uses the public URL when no internal URL is set", () => {
    delete process.env.SUPABASE_INTERNAL_URL;
    expect(serverSupabaseUrl("http://127.0.0.1:54321")).toBe("http://127.0.0.1:54321");
  });

  it("uses the internal URL when set", () => {
    process.env.SUPABASE_INTERNAL_URL = "http://host.docker.internal:54321";
    expect(serverSupabaseUrl("http://127.0.0.1:54321")).toBe("http://host.docker.internal:54321");
  });
});
