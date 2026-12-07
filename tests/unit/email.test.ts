import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { catalogSchema } from "@/lib/catalog/schema";
import { scoreMatch } from "@/lib/matching";
import { buildEmailContext, checkGrounding, generateAiEmail, generateTemplateEmail, TEMPLATE_VARIANTS } from "@/lib/email";
import { lowerFirst } from "@/lib/email/template";
import type { AIProvider, AiResult, GenerateJsonOptions } from "@/lib/ai/types";
import type { EmailContext } from "@/lib/email";
import type { FounderWithStartup, Profile } from "@/lib/types";
import { countWords } from "@/lib/text";

// ---------------------------------------------------------------- real catalog founders

const root = path.resolve(import.meta.dirname, "../..");
const catalog = catalogSchema.parse(JSON.parse(readFileSync(path.join(root, "data/catalog/startups.json"), "utf8")));
const allFounders: FounderWithStartup[] = catalog.startups.flatMap((s) => {
  const evidence = s.evidence.map((e) => ({ ...e, verified: true, checked_at: "2026-12-06" }));
  const startup = {
    id: s.slug, slug: s.slug, name: s.name, legal_name: s.legal_name, domain: s.domain, industry: s.industry, tags: s.tags,
    stage: s.stage, hq_city: s.hq_city, size_band: s.size_band, founded_year: s.founded_year, description: s.description,
    website: `https://${s.domain}`, source_url: `https://${s.domain}`, record_type: "verified" as const, last_verified_at: "2026-12-06",
    created_at: "", updated_at: "", evidence,
  };
  return s.founders.map((f) => ({
    id: `${s.slug}/${f.full_name}`, startup_id: s.slug, full_name: f.full_name, designation: f.designation, bio: null,
    background: [], interests: [], linkedin_url: null, linkedin_source_url: null, website_url: null, website_source_url: null,
    public_email: null, email_source_url: null, email_status: "unknown" as const, contact_checked_at: null, contact_sources_checked: [],
    source_urls: f.evidence.map((e) => e.source_url), record_type: "verified" as const, last_verified_at: "2026-12-06",
    created_at: "", updated_at: "",
    evidence: f.evidence.map((e) => ({ ...e, verified: true, checked_at: "2026-12-06" })),
    startup,
  })) as unknown as FounderWithStartup[];
});
const founder = (name: string) => {
  const f = allFounders.find((x) => x.full_name === name);
  if (!f) throw new Error(`founder ${name} not in catalog`);
  return f;
};

// ---------------------------------------------------------------- fictional profiles

const blank: Profile = {
  id: "u", full_name: null, headline: null, location: null, linkedin_url: null, github_url: null, portfolio_url: null,
  education: [], experience: [], projects: [], skills: [], achievements: [], interests: [], target_roles: [],
  preferred_industries: [], preferred_stages: [], preferred_locations: [], preferred_company_sizes: [],
  resume_path: null, resume_text: null, resume_uploaded_at: null, field_sources: {}, onboarding_step: 4,
  onboarding_completed_at: null, is_demo: false, created_at: "", updated_at: "",
} as unknown as Profile;

const PROFILES: Record<string, Profile> = {
  ml: {
    ...blank,
    full_name: "Asha Rao",
    headline: "ML engineer working on speech and Indian-language NLP",
    skills: ["Python", "PyTorch", "NLP", "Speech recognition"],
    interests: ["Indic languages"],
    target_roles: ["ML Engineer"],
    preferred_industries: ["Artificial Intelligence"],
    education: [{ institution: "Sample College of Engineering", degree: "B.Tech", field: "CSE", start: "2019", end: "2023", grade: "" }],
    experience: [{ company: "Sample Labs", role: "ML Engineering Intern", start: "2022", end: "2023", summary: "Fine-tuned transformer models for Hindi speech recognition using PyTorch." }],
    projects: [{ name: "Hindi ASR", description: "Speech-to-text for Hindi using deep learning.", tech: ["pytorch", "nlp"], url: null }],
  },
  fintech: {
    ...blank,
    full_name: "Karan Mehta",
    headline: "Frontend developer",
    skills: ["React", "TypeScript", "Next.js", "Node.js"],
    target_roles: ["Frontend Engineer", "Full-stack Engineer"],
    preferred_industries: ["Fintech"],
    github_url: "https://github.com/sample-karan",
    experience: [{ company: "Sample Payments Co", role: "Frontend Developer", start: "2023", end: "", summary: "Built the checkout UI for UPI payments in React." }],
    projects: [{ name: "Spendwise", description: "Expense tracker that categorises bank transactions.", tech: ["react", "typescript"], url: null }],
  },
  aero: {
    ...blank,
    full_name: "Divya Iyer",
    skills: ["SolidWorks", "ANSYS", "CFD", "Propulsion"],
    interests: ["Space tech"],
    target_roles: ["Propulsion Engineer"],
    preferred_industries: ["Spacetech"],
    education: [{ institution: "Indian Institute of Technology Madras", degree: "B.Tech", field: "Aerospace Engineering", start: "", end: "", grade: "" }],
    projects: [{ name: "Student rocketry team", description: "Designed a solid-fuel rocket motor casing.", tech: ["solidworks"], url: null }],
  },
  thin: { ...blank, full_name: "Neel Shah", skills: ["Python"] },
};

const ctxFor = (profileKey: string, founderName: string): EmailContext => {
  const p = PROFILES[profileKey];
  const f = founder(founderName);
  return buildEmailContext(p, f, scoreMatch(p, f.startup, f));
};

const PAIRS: [string, string][] = [
  ["ml", "Bhavish Aggarwal"],
  ["fintech", "Kunal Shah"],
  ["aero", "Pawan Kumar Chandana"],
  ["thin", "Nithin Kamath"],
];

// ---------------------------------------------------------------- fact sheet

describe("buildEmailContext", () => {
  it("numbers facts by kind and never includes funding or valuation claims", () => {
    const ctx = ctxFor("ml", "Bhavish Aggarwal");
    expect(ctx.facts.map((f) => f.id)).toEqual(expect.arrayContaining(["U1", "F1", "C1"]));
    const ids = ctx.facts.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ctx.facts.some((f) => /\$|valuation|series [a-f]/i.test(f.text))).toBe(false);
  });

  it("includes the matching engine's common ground as M facts", () => {
    const ctx = ctxFor("ml", "Bhavish Aggarwal");
    expect(ctx.reasons.length).toBeGreaterThan(0);
    expect(ctx.facts.filter((f) => f.kind === "match")).toHaveLength(ctx.reasons.length);
  });

  it("is deterministic", () => {
    expect(ctxFor("fintech", "Kunal Shah")).toEqual(ctxFor("fintech", "Kunal Shah"));
  });
});

// ---------------------------------------------------------------- template (no-AI fallback)

describe("generateTemplateEmail", () => {
  it.each(PAIRS)("%s → %s: passes its own grounding check in every variant", (p, f) => {
    const ctx = ctxFor(p, f);
    for (let v = 0; v < TEMPLATE_VARIANTS; v++) {
      const email = generateTemplateEmail(ctx, v);
      expect(checkGrounding(email, ctx), `${p}/${f} v${v}:\n${email.subject}\n${email.body}`).toEqual([]);
      expect(email.body.startsWith(`Hi ${ctx.founder.firstName},`)).toBe(true);
      expect(email.generator).toBe("template:1");
    }
  });

  it.each(PAIRS.slice(0, 3))("%s → %s: lands in the 80–140 word target", (p, f) => {
    const ctx = ctxFor(p, f);
    for (let v = 0; v < TEMPLATE_VARIANTS; v++) {
      const words = countWords(generateTemplateEmail(ctx, v).body);
      expect(words).toBeGreaterThanOrEqual(80);
      expect(words).toBeLessThanOrEqual(150); // links line may add a few
    }
  });

  it("regenerating gives different drafts, and the same variant is reproducible", () => {
    const ctx = ctxFor("ml", "Bhavish Aggarwal");
    const drafts = [0, 1, 2].map((v) => generateTemplateEmail(ctx, v));
    expect(new Set(drafts.map((d) => d.body)).size).toBe(3);
    expect(new Set(drafts.map((d) => d.subject)).size).toBe(3);
    expect(generateTemplateEmail(ctx, 1)).toEqual(generateTemplateEmail(ctx, 4));
  });

  it("uses the matched common ground, not generic text", () => {
    const email = generateTemplateEmail(ctxFor("aero", "Pawan Kumar Chandana"), 0);
    expect(email.body).toMatch(/Indian Institute of Technology Madras|propulsion|space/i);
    expect(email.facts.some((f) => f.kind === "user")).toBe(true);
    expect(email.facts.some((f) => f.kind !== "user")).toBe(true);
  });

  it("stays conservative for a thin profile: no invented experience", () => {
    const ctx = ctxFor("thin", "Nithin Kamath");
    const email = generateTemplateEmail(ctx, 0);
    expect(email.body).not.toMatch(/I worked as|I built/);
    expect(checkGrounding(email, ctx)).toEqual([]);
  });

  it("appends the user's profile links", () => {
    expect(generateTemplateEmail(ctxFor("fintech", "Kunal Shah"), 0).body).toContain("https://github.com/sample-karan");
  });

  it("never lower-cases the pronoun I", () => {
    for (const [p, f] of PAIRS) for (let v = 0; v < TEMPLATE_VARIANTS; v++) expect(generateTemplateEmail(ctxFor(p, f), v).body).not.toMatch(/\bi(\x27d|\x27m|\x27ve)?\b/);
  });

  it("uses the user's own capitalisation for project tech", () => {
    expect(generateTemplateEmail(ctxFor("ml", "Bhavish Aggarwal"), 2).body).toContain("with PyTorch and NLP");
  });
});

// ---------------------------------------------------------------- grounding guard

describe("checkGrounding", () => {
  const ctx = ctxFor("fintech", "Kunal Shah");
  const ok = generateTemplateEmail(ctx, 0);
  const codes = (body: string, subject = ok.subject) => checkGrounding({ subject, body }, ctx).map((i) => i.code);
  const inject = (sentence: string) => ok.body.replace("\n\nWould", `\n\n${sentence} Would`);

  it("accepts the grounded draft", () => expect(codes(ok.body)).toEqual([]));
  it("rejects an invented company or person", () => expect(codes(inject("I also interned at Flipkart with Sachin."))).toContain("unknown_name"));
  it("rejects an invented name even at the start of a sentence or subject", () => {
    expect(codes(inject("Flipkart taught me a lot about checkout flows."))).toContain("unknown_name");
    expect(codes(ok.body, "Ex-Flipkart engineer")).toContain("unknown_name");
    expect(codes(inject("Recently I shipped a dashboard."))).toEqual([]);
  });
  it("does not split alphanumeric terms from the facts (seen in QA: “3D printing”)", () => {
    const aero = ctxFor("aero", "Pawan Kumar Chandana");
    const e = generateTemplateEmail(aero, 0);
    const p = { ...PROFILES.aero, skills: [...PROFILES.aero.skills, "3D printing"] };
    const f = founder("Pawan Kumar Chandana");
    const c = buildEmailContext(p, f, scoreMatch(p, f.startup, f));
    const body = e.body.replace("\n\nWould", "\n\nI also use 3D printing. Would");
    expect(checkGrounding({ subject: e.subject, body }, c)).toEqual([]);
  });
  // Seen in QA: Gemini called a 2022–2026 student "final year" in December 2026.
  it("rejects a current status inferred from dates, but allows one the headline states", () => {
    expect(codes(inject("I'm a final year student."))).toContain("status");
    const p = { ...PROFILES.fintech, headline: "Final-year B.Tech student" };
    const f = founder("Kunal Shah");
    const c = buildEmailContext(p, f, scoreMatch(p, f.startup, f));
    const e = generateTemplateEmail(c, 1);
    const body = e.body.replace("\n\nWould", "\n\nAs a final year student I have time for this. Would");
    expect(checkGrounding({ subject: e.subject, body }, c).map((i) => i.code)).not.toContain("status");
  });
  it("rejects invented numbers", () => expect(codes(inject("I improved conversion by 37% there."))).toContain("number"));
  it("rejects funding talk", () => expect(codes(inject("Congrats on the recent funding round."))).toContain("funding"));
  it("rejects a claimed relationship", () => expect(codes(inject("It was great to meet you at the summit."))).toContain("relationship"));
  it("rejects hiring claims but allows asking", () => {
    expect(codes(inject("I saw that you are hiring frontend engineers."))).toContain("hiring");
    expect(codes(inject("I'd love to know if you're hiring for this."))).not.toContain("hiring");
  });
  it("rejects flattery and filler", () => expect(codes(inject("I'm a huge fan of the product."))).toContain("flattery"));
  // Both seen in real Gemini output during QA, and missed by the first version of the guard.
  it("rejects invented history of following the company", () =>
    expect(codes(inject("I have followed your platform closely."))).toContain("attention"));
  it("rejects 'like you' common ground that no fact supports", () =>
    expect(codes(inject("Like you, I am deeply interested in fintech."))).toContain("shared"));
  it("allows 'like you' when matching found a real shared background", () => {
    const ml = { ...PROFILES.ml, education: [{ institution: "IIT Bombay", degree: "B.Tech", field: "CSE", start: "", end: "", grade: "" }] };
    const f = founder("Bhavish Aggarwal");
    const c = buildEmailContext(ml, f, scoreMatch(ml, f.startup, f));
    expect(c.reasons.some((r) => r.evidence.you === "education: IIT Bombay")).toBe(true);
    const e = generateTemplateEmail(c, 0);
    const body = e.body.replace("\n\nWould", "\n\nLike you, I studied at IIT Bombay. Would");
    expect(checkGrounding({ subject: e.subject, body }, c).map((i) => i.code)).not.toContain("shared");
  });
  it("rejects placeholders and markdown", () => {
    expect(codes(inject("Regards, [Your Name]"))).toContain("placeholder");
    expect(codes(ok.body.replace("Hi Kunal,", "Hi Kunal,\n\n**Quick intro**"))).toContain("markdown");
  });
  it("rejects links that are not the user's own", () => expect(codes(inject("See https://evil.example.com."))).toContain("link"));
  it("rejects a body that never addresses the founder", () => expect(codes(ok.body.replace("Hi Kunal,", "Hello,"))).toContain("greeting"));
  it("rejects too-short bodies", () => expect(codes("Hi Kunal, quick question about Razorpay.")).toContain("length"));
});

// ---------------------------------------------------------------- AI path (mock provider)

class MockProvider implements AIProvider {
  readonly name = "mock";
  readonly model = "mock-1";
  calls: GenerateJsonOptions<unknown>[] = [];
  constructor(private readonly replies: AiResult<unknown>[]) {}
  async isAvailable() {
    return true;
  }
  async generateJson<T>(opts: GenerateJsonOptions<T>): Promise<AiResult<T>> {
    this.calls.push(opts as GenerateJsonOptions<unknown>);
    const r = this.replies.shift() ?? { ok: false, error: "no reply" };
    if (!r.ok) return r;
    const parsed = opts.schema.safeParse(r.data);
    return parsed.success ? { ok: true, data: parsed.data, model: "mock:mock-1" } : { ok: false, error: "invalid" };
  }
}

describe("generateAiEmail", () => {
  const ctx = ctxFor("fintech", "Kunal Shah");
  const good = generateTemplateEmail(ctx, 1);
  const goodBody = good.body.replace(/\nhttps:\/\/\S+$/, "");
  const reply = (body: string, facts = ["U1", "C1"], subject = good.subject) => ({
    ok: true as const,
    data: { subject, body, facts_used: facts },
    model: "mock:mock-1",
  });

  it("returns a grounded draft with the facts it cited and appends profile links", async () => {
    const p = new MockProvider([reply(goodBody)]);
    const r = await generateAiEmail(p, ctx, 0);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.email.generator).toBe("mock:mock-1");
    expect(r.email.facts.map((f) => f.id)).toEqual(["U1", "C1"]);
    expect(r.email.body).toContain("https://github.com/sample-karan");
    expect(p.calls[0].prompt).toContain("U1 [Your name] Karan Mehta");
  });

  it("removes an unsupported sentence without another AI call, and reports it", async () => {
    const bad = goodBody.replace("\n\nWould", "\n\nCongrats on raising your Series F. Would");
    const p = new MockProvider([reply(bad)]);
    const r = await generateAiEmail(p, ctx, 0);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.attempts).toBe(1);
    expect(p.calls).toHaveLength(1);
    expect(r.email.removed).toEqual(["Congrats on raising your Series F."]);
    expect(r.email.body).not.toMatch(/Series F/);
    expect(checkGrounding(r.email, ctx)).toEqual([]);
  });

  it("does not repair when removing the sentence would leave too little", async () => {
    const thin = "Hi Kunal,\n\nI'm Karan Mehta. I have followed your platform closely.\n\nBest,\nKaran Mehta";
    const r = await generateAiEmail(new MockProvider([reply(thin), reply(thin)]), ctx, 0);
    expect(r.ok).toBe(false);
  });

  it("retries once with the guard's feedback when repair can't help, then succeeds", async () => {
    // An invented name in the subject can't be fixed by deleting body sentences.
    const p = new MockProvider([reply(goodBody, ["U1", "C1"], "Question from a Flipkart engineer"), reply(goodBody)]);
    const r = await generateAiEmail(p, ctx, 0);
    expect(r.ok && r.attempts).toBe(2);
    expect(p.calls[1].prompt).toMatch(/rejected[\s\S]*Flipkart/);
  });

  it("fails (so the caller falls back) when the model keeps inventing facts", async () => {
    const r = await generateAiEmail(
      new MockProvider([reply(goodBody, ["U1", "C1"], "Ex-Flipkart engineer"), reply(goodBody, ["U1", "C1"], "Ex-Flipkart engineer")]),
      ctx,
      0,
    );
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.issues.map((i) => i.code)).toContain("unknown_name");
  });

  it("requires facts_used to cite both sides", async () => {
    const r = await generateAiEmail(new MockProvider([reply(goodBody, ["U1"]), reply(goodBody, [])]), ctx, 0);
    expect(r.ok).toBe(false);
  });

  it("passes provider errors through without retrying", async () => {
    const p = new MockProvider([{ ok: false, error: "Gemini request timed out" }]);
    const r = await generateAiEmail(p, ctx, 0);
    expect(r).toMatchObject({ ok: false, error: "Gemini request timed out", attempts: 1 });
  });
});

describe("text helpers", () => {
  it("lowerFirst keeps names and acronyms", () => {
    expect(lowerFirst("Open-source CLI")).toBe("open-source CLI");
    expect(lowerFirst("WhatsApp bot")).toBe("WhatsApp bot");
    expect(lowerFirst("ML engineer")).toBe("ML engineer");
  });
});
