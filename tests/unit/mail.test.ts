import { describe, expect, it } from "vitest";
import { buildTestMail, MailpitMailer, parseFrom, ResendMailer } from "@/lib/mail/providers";
import { generatorLabel } from "@/lib/email/labels";

type Call = { url: string; init: RequestInit };
const fakeFetch = (status: number, body: unknown, calls: Call[] = []) =>
  (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
const failingFetch = (async () => {
  throw new TypeError("fetch failed");
}) as typeof fetch;

const mail = { to: "me@example.com", from: "FoundrReach Test <test@foundrreach.local>", subject: "[Test] Hi", text: "Body" };

describe("buildTestMail", () => {
  it("marks the copy as a test that was not sent to the founder", () => {
    const m = buildTestMail({ subject: "Question about Razorpay", body: "Hi Harshil,\n\n…", founderName: "Harshil Mathur", companyName: "Razorpay", version: 3 });
    expect(m.subject).toBe("[Test] Question about Razorpay");
    expect(m.text).toMatch(/^TEST SEND FROM FOUNDRREACH: this copy went only to you\. It was NOT sent to Harshil Mathur \(Razorpay\)\./);
    expect(m.text).toContain("Draft v3");
    expect(m.text.endsWith("Hi Harshil,\n\n…")).toBe(true);
  });
});

describe("MailpitMailer", () => {
  it("posts to the Mailpit send API and returns its message id", async () => {
    const calls: Call[] = [];
    const r = await new MailpitMailer("http://127.0.0.1:54324", fakeFetch(200, { ID: "abc123" }, calls)).send(mail);
    expect(r).toEqual({ ok: true, messageId: "abc123" });
    expect(calls[0].url).toBe("http://127.0.0.1:54324/api/v1/send");
    const sent = JSON.parse(String(calls[0].init.body));
    expect(sent).toMatchObject({ From: { Email: "test@foundrreach.local", Name: "FoundrReach Test" }, To: [{ Email: "me@example.com" }], Subject: "[Test] Hi" });
  });
  it("reports HTTP errors and unreachable servers without throwing", async () => {
    expect(await new MailpitMailer("http://x", fakeFetch(400, { Error: "bad" })).send(mail)).toEqual({ ok: false, error: "Mailpit HTTP 400: bad" });
    expect(await new MailpitMailer("http://x", failingFetch).send(mail)).toEqual({ ok: false, error: "Could not reach Mailpit" });
  });
});

describe("ResendMailer (mocked; not exercised against the live API)", () => {
  it("sends with a bearer key and returns the id", async () => {
    const calls: Call[] = [];
    const r = await new ResendMailer("re_test_key_123", fakeFetch(200, { id: "re-1" }, calls)).send(mail);
    expect(r).toEqual({ ok: true, messageId: "re-1" });
    expect(calls[0].url).toBe("https://api.resend.com/emails");
    expect((calls[0].init.headers as Record<string, string>).authorization).toBe("Bearer re_test_key_123");
    expect(JSON.parse(String(calls[0].init.body)).to).toEqual(["me@example.com"]);
  });
  it("surfaces API errors", async () => {
    const r = await new ResendMailer("re_test_key_123", fakeFetch(403, { message: "domain not verified" })).send(mail);
    expect(r).toEqual({ ok: false, error: "Resend HTTP 403: domain not verified" });
  });
});

describe("helpers", () => {
  it("parseFrom handles named and bare addresses", () => {
    expect(parseFrom("A B <a@b.co>")).toEqual({ name: "A B", email: "a@b.co" });
    expect(parseFrom("a@b.co")).toEqual({ name: "", email: "a@b.co" });
  });
  it("generatorLabel describes where a draft came from", () => {
    expect(generatorLabel("manual")).toBe("written by you");
    expect(generatorLabel("template:1")).toBe("no-AI template");
    expect(generatorLabel("gemini:gemini-3.5-flash-lite+edited")).toBe("AI (gemini-3.5-flash-lite), edited by you");
    expect(generatorLabel("ollama:qwen2.5:7b-instruct")).toBe("AI (Ollama qwen2.5:7b-instruct)");
  });
});
