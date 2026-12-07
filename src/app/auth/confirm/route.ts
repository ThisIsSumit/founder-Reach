import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/redirect";

const OTP_TYPES = new Set<EmailOtpType>(["signup", "invite", "magiclink", "recovery", "email_change", "email"]);

/**
 * Landing point for links in Supabase auth emails (signup confirmation etc.).
 * Supports both the PKCE `?code=` redirect and the `?token_hash=&type=` form
 * used by custom email templates. On success the session cookie is set and the
 * user continues to `next` (same-site paths only).
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const next = safeNext(params.get("next"), "/onboarding");
  const supabase = await createClient();

  let error: string | null = "missing_token";
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;

  if (code) {
    ({ error } = await supabase.auth.exchangeCodeForSession(code).then((r) => ({ error: r.error?.message ?? null })));
  } else if (tokenHash && type && OTP_TYPES.has(type)) {
    ({ error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type }).then((r) => ({ error: r.error?.message ?? null })));
  }

  const url = request.nextUrl.clone();
  url.search = "";
  if (error) {
    url.pathname = "/login";
    url.searchParams.set("error", "confirm");
    return NextResponse.redirect(url);
  }
  url.pathname = next;
  return NextResponse.redirect(url);
}
