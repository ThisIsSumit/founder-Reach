import "server-only";
import { serverEnv } from "@/lib/server-env";
import { MailpitMailer, ResendMailer, type Mailer } from "./providers";

/** The configured test-send provider, or null when test sending is disabled. */
export function getMailer(): Mailer | null {
  switch (serverEnv.EMAIL_PROVIDER) {
    case "mailpit":
      return new MailpitMailer(serverEnv.MAILPIT_URL);
    case "resend":
      return serverEnv.RESEND_API_KEY ? new ResendMailer(serverEnv.RESEND_API_KEY) : null;
    default:
      return null;
  }
}

/** Why test sending is unavailable, for the UI. Null when it is available. */
export function mailerUnavailableReason(): string | null {
  if (serverEnv.EMAIL_PROVIDER === "none") return "Test sending is turned off (EMAIL_PROVIDER=none).";
  if (serverEnv.EMAIL_PROVIDER === "resend" && !serverEnv.RESEND_API_KEY) return "Resend is selected but RESEND_API_KEY is not set.";
  return null;
}

export const MAIL_FROM = () => serverEnv.EMAIL_FROM;
export { buildTestMail } from "./providers";
export type { Mailer } from "./providers";
