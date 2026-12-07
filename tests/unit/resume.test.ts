import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { extractPdfText } from "@/lib/resume/extract";
import { parseResume } from "@/lib/resume/parse";
import { enforceGrounding, isGrounded } from "@/lib/resume/grounding";
import { squash } from "@/lib/resume/normalize";
import { buildProfilePatch, defaultSelection, type ProfileSnapshot } from "@/lib/resume/apply";
import { redactForAI, refineWithAI } from "@/lib/resume/ai-refine";
import { OllamaProvider } from "@/lib/ai/ollama";
import { GeminiProvider } from "@/lib/ai/gemini";
import type { AIProvider, AiResult, GenerateJsonOptions } from "@/lib/ai/types";
import { parsedResumeSchema, type ParsedResume } from "@/lib/resume/types";

const fixture = (name: string) => new Uint8Array(readFileSync(path.join(__dirname, "../fixtures/resumes", name)));

async function loadText(name: string): Promise<string> {
  const res = await extractPdfText(fixture(name));
  if (!res.ok) throw new Error(res.error);
  return res.text;
}

/** Every string value in a parse must appear in the source text. */
function allValues(p: ParsedResume): string[] {
  const out: string[] = [];
  for (const f of Object.values(p.contact)) if (f) out.push(f.value);
  for (const e of p.education) out.push(e.institution, e.degree, e.field, e.start, e.end, e.grade);
  for (const e of p.experience) out.push(e.company, e.role, e.start, e.end, e.summary);
  for (const pr of p.projects) out.push(pr.name, pr.description, ...pr.tech, ...(pr.url ? [pr.url] : []));
  for (const k of ["skills", "achievements", "interests"] as const) out.push(...p[k].map((s) => s.value));
  return out.filter(Boolean);
}

const emptyProfile = (): ProfileSnapshot => ({
  full_name: null,
  headline: null,
  location: null,
  linkedin_url: null,
  github_url: null,
  portfolio_url: null,
  education: [],
  experience: [],
  projects: [],
  skills: [],
  achievements: [],
  interests: [],
  field_sources: {},
});

describe("extractPdfText", () => {
  it("rejects files that are not PDFs", async () => {
    const res = await extractPdfText(new TextEncoder().encode("hello, I am not a PDF at all"));
    expect(res).toEqual({ ok: false, error: expect.stringMatching(/valid PDF/) });
  });
  it("rejects empty files", async () => {
    expect((await extractPdfText(new Uint8Array())).ok).toBe(false);
  });
  it("reads a real text PDF", async () => {
    const res = await extractPdfText(fixture("aditi-verma.pdf"));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.pages).toBe(1);
      expect(res.text).toContain("Razorpay");
    }
  });
});

describe("parseResume — Aditi Verma fixture (student, 2 internships)", () => {
  let text: string;
  let parsed: ParsedResume;
  beforeAll(async () => {
    text = await loadText("aditi-verma.pdf");
    parsed = parseResume(text);
  });

  it("produces a schema-valid result with no warnings", () => {
    expect(parsedResumeSchema.safeParse(parsed).success).toBe(true);
    expect(parsed.warnings).toEqual([]);
  });

  it("extracts contact details", () => {
    expect(parsed.contact.full_name?.value).toBe("Aditi Verma");
    expect(parsed.contact.location?.value).toBe("Bengaluru, Karnataka");
    expect(parsed.contact.linkedin_url?.value).toMatch(/^https:\/\/(www\.)?linkedin\.com\/in\//);
    expect(parsed.contact.github_url?.value).toMatch(/^https:\/\/github\.com\//);
  });

  it("extracts education with degree, field, dates and grade", () => {
    const rvce = parsed.education.find((e) => e.institution.includes("R.V. College") || e.institution.includes("RV College") || e.institution.includes("RVCE"));
    expect(rvce).toBeDefined();
    expect(rvce?.degree).toBe("B.E.");
    expect(rvce?.field).toBe("Computer Science and Engineering");
    expect(rvce?.start).toBe("2022");
    expect(rvce?.end).toBe("2026");
    expect(rvce?.grade).toMatch(/8\.7/);
    expect(parsed.education).toHaveLength(2);
  });

  it("extracts experience entries with role and company separated", () => {
    const companies = parsed.experience.map((e) => e.company);
    expect(companies).toContain("Razorpay");
    const rzp = parsed.experience.find((e) => e.company === "Razorpay");
    expect(rzp?.role).toBe("Software Engineering Intern");
    expect(rzp?.summary.length).toBeGreaterThan(20);
    expect(parsed.experience).toHaveLength(2);
  });

  it("extracts projects with tech and links", () => {
    const k = parsed.projects.find((p) => p.name === "KisanSeva");
    expect(k?.tech).toEqual(expect.arrayContaining(["Python", "FastAPI"]));
    expect(k?.url).toMatch(/github\.com/);
  });

  it("extracts skill, achievement and interest lists", () => {
    expect(parsed.skills.length).toBeGreaterThanOrEqual(10);
    expect(parsed.skills.map((s) => s.value)).toEqual(expect.arrayContaining(["TypeScript", "PostgreSQL"]));
    expect(parsed.achievements.length).toBe(2);
    expect(parsed.interests.length).toBe(4);
  });

  it("every extracted value is grounded in the resume text and carries evidence", () => {
    const src = squash(text);
    for (const v of allValues(parsed)) expect(isGrounded(v, src), v).toBe(true);
    for (const s of parsed.skills) expect(s.evidence.length).toBeGreaterThan(0);
  });
});

describe("parseResume — Rahul Menon fixture (working professional)", () => {
  let parsed: ParsedResume;
  let text: string;
  beforeAll(async () => {
    text = await loadText("rahul-menon.pdf");
    parsed = parseResume(text);
  });

  it("extracts contact, education and current role", () => {
    expect(parsed.warnings).toEqual([]);
    expect(parsed.contact.full_name?.value).toBe("Rahul Menon");
    expect(parsed.contact.location?.value).toBe("Kochi, Kerala");
    expect(parsed.contact.portfolio_url?.value).toBe("https://rahulmenon.example.dev");
    expect(parsed.education[0]?.degree).toBe("B.Tech");
    const current = parsed.experience.find((e) => e.company === "Shiprocket");
    expect(current?.role).toBe("Backend Developer");
    expect(current?.end).toMatch(/present/i);
  });

  it("does not mistake the email domain for a portfolio", () => {
    expect(parsed.contact.portfolio_url?.value).not.toMatch(/@|example\.com$/);
  });

  it("is fully grounded", () => {
    const src = squash(text);
    for (const v of allValues(parsed)) expect(isGrounded(v, src), v).toBe(true);
  });
});

describe("parseResume — degenerate input", () => {
  it("returns empty sections plus warnings instead of guessing", () => {
    const p = parseResume("Just some words without any recognisable resume structure whatsoever. ".repeat(3));
    expect(p.education).toEqual([]);
    expect(p.experience).toEqual([]);
    expect(p.skills).toEqual([]);
    expect(p.warnings.some((w) => /No .*section/i.test(w))).toBe(true);
  });

  it("handles a large adversarial input quickly (no catastrophic backtracking)", () => {
    const nasty = [
      "SKILLS",
      ("a, ".repeat(2000) + "\n").repeat(3),
      "EXPERIENCE",
      ("Intern Intern Intern - - - | | | Jan 2020 – ".repeat(200) + "\n").repeat(5),
      "EDUCATION",
      ("University of ".repeat(300) + "\n").repeat(5),
      "x".repeat(20000),
    ].join("\n");
    const t0 = performance.now();
    parseResume(nasty.slice(0, 60000));
    expect(performance.now() - t0).toBeLessThan(2000);
  });
});

describe("enforceGrounding", () => {
  it("drops values that are not in the source and records a warning", async () => {
    const text = await loadText("aditi-verma.pdf");
    const base = parseResume(text);
    const tampered: ParsedResume = {
      ...base,
      skills: [...base.skills, { value: "Quantum Blockchain", evidence: "x", method: "rules" }],
      experience: [...base.experience, { company: "Google", role: "Staff Engineer", start: "", end: "", summary: "", evidence: "x", method: "rules" }],
    };
    const g = enforceGrounding(tampered, text);
    expect(g.skills.map((s) => s.value)).not.toContain("Quantum Blockchain");
    expect(g.experience.map((e) => e.company)).not.toContain("Google");
    expect(g.warnings.at(-1)).toMatch(/Removed 2 value/);
  });
});

describe("buildProfilePatch / defaultSelection", () => {
  let parsed: ParsedResume;
  beforeAll(async () => {
    parsed = parseResume(await loadText("aditi-verma.pdf"));
  });

  it("applies the default selection to an empty profile and marks provenance", () => {
    const profile = emptyProfile();
    const sel = defaultSelection(profile, parsed);
    const { patch, added } = buildProfilePatch(profile, parsed, sel);
    expect(patch.full_name).toBe("Aditi Verma");
    expect(patch.education).toHaveLength(2);
    expect(patch.skills?.length).toBe(parsed.skills.length);
    expect(added).toBe(sel.length);
    expect(patch.field_sources).toMatchObject({ full_name: "resume", skills: "resume", education: "resume" });
  });

  it("does not pre-select contact fields the user already filled", () => {
    const profile = { ...emptyProfile(), full_name: "Aditi V." };
    expect(defaultSelection(profile, parsed)).not.toContain("contact.full_name");
  });

  it("only applies selected items", () => {
    const { patch } = buildProfilePatch(emptyProfile(), parsed, ["skills.0", "education.1"]);
    expect(patch.skills).toEqual([parsed.skills[0]?.value]);
    expect(patch.education?.[0]?.institution).toBe(parsed.education[1]?.institution);
    expect(patch.full_name).toBeUndefined();
    expect(Object.keys(patch.field_sources ?? {}).sort()).toEqual(["education", "skills"]);
  });

  it("appends without duplicating and never deletes existing entries", () => {
    const first = buildProfilePatch(emptyProfile(), parsed, defaultSelection(emptyProfile(), parsed)).patch;
    const profile: ProfileSnapshot = {
      ...emptyProfile(),
      ...first,
      skills: [...(first.skills ?? []).map((s) => s.toUpperCase()), "Rust"],
      field_sources: { skills: "user" },
    };
    const { patch, added } = buildProfilePatch(profile, parsed, defaultSelection(profile, parsed));
    expect(added).toBe(0);
    expect(patch).toEqual({});
    expect(profile.skills).toContain("Rust");
  });
});

/** A fake provider: returns canned JSON, validated through the real schema. */
class FakeProvider implements AIProvider {
  readonly name = "fake";
  readonly model = "fake-1";
  calls = 0;
  constructor(private readonly payload: unknown) {}
  async isAvailable() {
    return true;
  }
  async generateJson<T>(opts: GenerateJsonOptions<T>): Promise<AiResult<T>> {
    this.calls++;
    const r = opts.schema.safeParse(this.payload);
    return r.success ? { ok: true, data: r.data, model: "fake:fake-1" } : { ok: false, error: "invalid" };
  }
}

describe("refineWithAI", () => {
  const text = "Priya Nair\nKochi\nI build data pipelines with Python and Airflow. I enjoy chess.";

  it("fills only empty sections and drops anything the model invented", async () => {
    const base = parseResume(text);
    const provider = new FakeProvider({
      skills: ["Python", "Airflow", "Kubernetes"],
      interests: ["chess", "skydiving"],
      experience: [{ company: "Infosys", role: "Data Engineer" }],
    });
    const { parsed, usedAI } = await refineWithAI(provider, text, base);
    expect(usedAI).toBe(true);
    expect(parsed.skills.map((s) => s.value)).toEqual(["Python", "Airflow"]);
    expect(parsed.skills.every((s) => s.method === "ai")).toBe(true);
    expect(parsed.interests.map((s) => s.value)).toEqual(["chess"]);
    expect(parsed.experience).toEqual([]);
    expect(parsed.parserVersion).toContain("fake:fake-1");
  });

  it("does not call the model when nothing is missing", async () => {
    const full = parseResume(await loadText("aditi-verma.pdf"));
    const provider = new FakeProvider({});
    const res = await refineWithAI(provider, "", full);
    expect(res.usedAI).toBe(false);
    expect(provider.calls).toBe(0);
  });

  it("falls back to the rules result when the model output is malformed", async () => {
    const base = parseResume(text);
    const res = await refineWithAI(new FakeProvider({ skills: "not-an-array" }), text, base);
    expect(res.usedAI).toBe(false);
    expect(res.parsed).toBe(base);
    expect(res.note).toMatch(/skipped/);
  });
});

describe("OllamaProvider", () => {
  const schema = z.object({ answer: z.string() });
  const opts = { system: "s", prompt: "p", schema };
  const respond = (body: unknown, status = 200): typeof fetch =>
    (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;

  it("returns validated JSON from the chat endpoint", async () => {
    const p = new OllamaProvider("http://x", "m", respond({ message: { content: '{"answer":"ok"}' } }));
    expect(await p.generateJson(opts)).toEqual({ ok: true, data: { answer: "ok" }, model: "ollama:m" });
  });
  it("rejects non-JSON and schema-invalid output", async () => {
    const bad = new OllamaProvider("http://x", "m", respond({ message: { content: "Sure! Here you go" } }));
    expect((await bad.generateJson(opts)).ok).toBe(false);
    const wrong = new OllamaProvider("http://x", "m", respond({ message: { content: '{"answer":3}' } }));
    expect((await wrong.generateJson(opts)).ok).toBe(false);
  });
  it("reports HTTP errors and network failures without throwing", async () => {
    expect(await new OllamaProvider("http://x", "m", respond({}, 500)).generateJson(opts)).toEqual({ ok: false, error: "Ollama returned HTTP 500" });
    const down = new OllamaProvider("http://x", "m", (async () => {
      throw new Error("ECONNREFUSED");
    }) as typeof fetch);
    expect(await down.generateJson(opts)).toEqual({ ok: false, error: "ECONNREFUSED" });
    expect(await down.isAvailable()).toBe(false);
  });
  it("is available only when the configured model is installed", async () => {
    const tags = respond({ models: [{ name: "llama3:latest" }, { name: "m:latest" }] });
    expect(await new OllamaProvider("http://x", "m", tags).isAvailable()).toBe(true);
    expect(await new OllamaProvider("http://x", "other", tags).isAvailable()).toBe(false);
  });
});

describe("GeminiProvider", () => {
  const schema = z.object({ answer: z.string() });
  const opts = { system: "sys", prompt: "user prompt", schema };
  const KEY = "test-key-1234567890";
  const reply = (body: unknown, status = 200) => {
    const calls: { url: string; init: RequestInit }[] = [];
    const impl = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response(JSON.stringify(body), { status });
    }) as unknown as typeof fetch;
    return { impl, calls };
  };
  const ok = (text: string, extra: Record<string, unknown> = {}) => ({
    candidates: [{ content: { parts: [{ text }] }, finishReason: "STOP", ...extra }],
  });

  it("sends the key in a header (never the URL) and requests JSON output", async () => {
    const { impl, calls } = reply(ok('{"answer":"hi"}'));
    const res = await new GeminiProvider(KEY, "gemini-3.5-flash-lite", impl).generateJson(opts);
    expect(res).toEqual({ ok: true, data: { answer: "hi" }, model: "gemini:gemini-3.5-flash-lite" });
    const call = calls[0]!;
    expect(call.url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent");
    expect(call.url).not.toContain(KEY);
    expect((call.init.headers as Record<string, string>)["x-goog-api-key"]).toBe(KEY);
    const body = JSON.parse(String(call.init.body));
    expect(body.systemInstruction.parts[0].text).toBe("sys");
    expect(body.contents[0].parts[0].text).toBe("user prompt");
    expect(body.generationConfig).toMatchObject({ temperature: 0, responseMimeType: "application/json" });
  });

  it("accepts fenced JSON and ignores thought parts", async () => {
    const { impl } = reply({
      candidates: [{ finishReason: "STOP", content: { parts: [{ text: "thinking...", thought: true }, { text: '```json\n{"answer":"x"}\n```' }] } }],
    });
    expect(await new GeminiProvider(KEY, "m", impl).generateJson(opts)).toMatchObject({ ok: true, data: { answer: "x" } });
  });

  it("fails safely on blocked prompts, early stops, invalid JSON and schema mismatches", async () => {
    const run = async (body: unknown) => new GeminiProvider(KEY, "m", reply(body).impl).generateJson(opts);
    expect(await run({ promptFeedback: { blockReason: "SAFETY" } })).toEqual({ ok: false, error: "Gemini blocked the prompt (SAFETY)" });
    expect(await run(ok('{"answer":', { finishReason: "MAX_TOKENS" }))).toEqual({ ok: false, error: "Gemini stopped early (MAX_TOKENS)" });
    expect(await run({ candidates: [] })).toEqual({ ok: false, error: "Gemini returned no candidates" });
    expect((await run(ok("Sure, here is the JSON"))).ok).toBe(false);
    expect((await run(ok('{"answer":42}'))).ok).toBe(false);
  });

  it("reports API errors (bad key, unknown model) without leaking the key", async () => {
    const { impl } = reply({ error: { message: "API key not valid. Please pass a valid API key.", status: "INVALID_ARGUMENT" } }, 400);
    const res = await new GeminiProvider(KEY, "m", impl).generateJson(opts);
    expect(res).toEqual({ ok: false, error: "Gemini HTTP 400: API key not valid. Please pass a valid API key." });
    expect(JSON.stringify(res)).not.toContain(KEY);
  });

  it("handles network failure and reports availability from the key", async () => {
    const down = (async () => {
      throw new TypeError("fetch failed");
    }) as typeof fetch;
    expect(await new GeminiProvider(KEY, "m", down).generateJson(opts)).toEqual({ ok: false, error: "Could not reach the Gemini API" });
    expect(await new GeminiProvider(KEY, "m", down).isAvailable()).toBe(true);
    expect(await new GeminiProvider("", "m", down).isAvailable()).toBe(false);
  });

  it("works end-to-end with refineWithAI, still grounded", async () => {
    const text = "Priya Nair\npriya@mail.example +91 98765 43210\nI build pipelines with Python and Airflow.";
    const { impl, calls } = reply(ok(JSON.stringify({ skills: ["Python", "Airflow", "Spark"] })));
    const { parsed, usedAI } = await refineWithAI(new GeminiProvider(KEY, "m", impl), text, parseResume(text));
    expect(usedAI).toBe(true);
    expect(parsed.skills.map((s) => s.value)).toEqual(["Python", "Airflow"]);
    const sent = JSON.parse(String(calls[0]!.init.body)).contents[0].parts[0].text as string;
    expect(sent).not.toContain("priya@mail.example");
    expect(sent).not.toContain("98765");
  });
});

describe("redactForAI", () => {
  it("removes email addresses and Indian phone numbers but keeps the rest", () => {
    const out = redactForAI("Aditi Verma | aditi.v@example.com | +91 98450-12345 | Bengaluru\nSkills: Python");
    expect(out).toBe("Aditi Verma | [email removed] | [phone removed] | Bengaluru\nSkills: Python");
  });
});
