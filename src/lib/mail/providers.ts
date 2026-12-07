/**
 * Outbound mail for test-send-to-self ONLY. Callers must pass the signed-in
 * user's own address; nothing in FoundrReach sends to founders.
 */
export type OutgoingMail = { to: string; from: string; subject: string; text: string };
export type SendResult = { ok: true; messageId: string } | { ok: false; error: string };

export interface Mailer {
  /** Short name stored in email_sends.provider. */
  readonly name: string;
  /** Shown to the user so they know where the test went. */
  readonly label: string;
  /** Where the user can read the test (local sandbox UI), if any. */
  readonly inboxUrl: string | null;
  send(mail: OutgoingMail): Promise<SendResult>;
}

/** Splits "Name <addr@x>" into its parts; a bare address is accepted. */
export function parseFrom(from: string): { name: string; email: string } {
  const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(from);
  return m ? { name: m[1], email: m[2] } : { name: "", email: from.trim() };
}

/**
 * Mailpit, the local SMTP sandbox bundled with `supabase start`. Messages are
 * captured in a web inbox and never leave the machine.
 */
export class MailpitMailer implements Mailer {
  readonly name = "mailpit";
  readonly label = "Mailpit (local test inbox; nothing leaves this machine)";
  constructor(
    private readonly baseUrl: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}
  get inboxUrl() {
    return this.baseUrl;
  }

  async send(mail: OutgoingMail): Promise<SendResult> {
    const from = parseFrom(mail.from);
    try {
      const res = await this.fetchImpl(`${this.baseUrl}/api/v1/send`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          From: { Email: from.email, Name: from.name },
          To: [{ Email: mail.to }],
          Subject: mail.subject,
          Text: mail.text,
          Tags: ["foundrreach-test"],
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { ID?: string; Error?: string };
      if (!res.ok || !body.ID) return { ok: false, error: `Mailpit HTTP ${res.status}: ${body.Error ?? "no message id returned"}` };
      return { ok: true, messageId: body.ID };
    } catch (e) {
      return { ok: false, error: e instanceof Error && e.name === "TimeoutError" ? "Mailpit timed out" : "Could not reach Mailpit" };
    }
  }
}

/** Resend's HTTP API (https://resend.com/docs/api-reference/emails/send-email). Server-side only. */
export class ResendMailer implements Mailer {
  readonly name = "resend";
  readonly label = "Resend";
  readonly inboxUrl = null;
  constructor(
    private readonly apiKey: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async send(mail: OutgoingMail): Promise<SendResult> {
    try {
      const res = await this.fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${this.apiKey}` },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({ from: mail.from, to: [mail.to], subject: mail.subject, text: mail.text }),
      });
      const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
      if (!res.ok || !body.id) return { ok: false, error: `Resend HTTP ${res.status}: ${(body.message ?? "send failed").slice(0, 200)}` };
      return { ok: true, messageId: body.id };
    } catch (e) {
      return { ok: false, error: e instanceof Error && e.name === "TimeoutError" ? "Resend timed out" : "Could not reach Resend" };
    }
  }
}

/** The text actually delivered: clearly a test, clearly not sent to the founder. */
export function buildTestMail(input: { subject: string; body: string; founderName: string; companyName: string; version: number }) {
  return {
    subject: `[Test] ${input.subject}`,
    text: [
      `TEST SEND FROM FOUNDRREACH: this copy went only to you. It was NOT sent to ${input.founderName} (${input.companyName}).`,
      `Draft v${input.version}. Review it, then send it yourself from your own mail client if you're happy with it.`,
      "----------------------------------------------------------------",
      "",
      input.body,
    ].join("\n"),
  };
}
