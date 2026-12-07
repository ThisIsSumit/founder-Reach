import { describe, expect, it } from "vitest";
import reportJson from "../../data/catalog/verification.json";
import { checkKey, verificationReportSchema } from "@/lib/catalog/schema";
import { catalogFounders, catalogStats } from "@/lib/showcase/catalog";
import { SAMPLE_PERSONAS } from "@/lib/showcase/personas";
import { attributeSentence, showcaseCases, splitSentences, type ShowcaseCase } from "@/lib/showcase/case";
import type { EmailFact } from "@/lib/email";

const report = verificationReportSchema.parse(reportJson);
const passed = new Set(report.checks.filter((c) => c.ok).map((c) => checkKey(c.source_url, c.excerpt)));

describe("landing showcase: catalog", () => {
  it("only exposes evidence that was re-found on its source page", () => {
    const founders = catalogFounders();
    expect(founders.length).toBeGreaterThan(0);
    for (const f of founders) {
      expect(f.record_type).toBe("verified");
      expect(f.evidence.length).toBeGreaterThan(0);
      for (const e of [...f.evidence, ...f.startup.evidence]) {
        expect(passed.has(checkKey(e.source_url, e.excerpt))).toBe(true);
      }
      expect(f.startup.evidence.some((e) => e.field === "what_it_does")).toBe(true);
    }
  });

  it("never marks a founder email as verified", () => {
    for (const f of catalogFounders()) {
      expect(["unverified", "not_available"]).toContain(f.email_status);
      if (f.email_status === "not_available") expect(f.public_email).toBeNull();
      if (f.public_email) expect(f.email_source_url).toBeTruthy();
    }
  });

  it("reports counts derived from the data", () => {
    const stats = catalogStats();
    expect(stats.founders).toBe(catalogFounders().length);
    expect(stats.startups).toBe(stats.startupNames.length);
    expect(stats.checkedAt).toBe(report.checked_at);
    for (const f of catalogFounders()) expect(stats.startupNames).toContain(f.startup.name);
  });
});

describe("landing showcase: sample profiles", () => {
  it("are all flagged as demo data and are not catalog founders", () => {
    const founderNames = new Set(catalogFounders().map((f) => f.full_name));
    expect(SAMPLE_PERSONAS.length).toBeGreaterThanOrEqual(2);
    for (const p of SAMPLE_PERSONAS) {
      expect(p.profile.is_demo).toBe(true);
      if (p.profile.full_name) expect(founderNames.has(p.profile.full_name)).toBe(false);
    }
  });
});

describe("landing showcase: worked cases", () => {
  const cases = showcaseCases();
  const catalogIds = new Set(catalogFounders().map((f) => f.id));

  it("builds one case per sample profile, with real founders ranked by score", () => {
    expect(cases).toHaveLength(SAMPLE_PERSONAS.length);
    for (const c of cases) {
      expect(c.top.length).toBeGreaterThan(0);
      for (const f of c.top) expect(catalogIds.has(f.id)).toBe(true);
      const scores = c.top.map((f) => f.score);
      expect([...scores].sort((a, b) => b - a)).toEqual(scores);
      expect(new Set(c.top.map((f) => f.company)).size).toBe(c.top.length);
      expect(c.founder.id).toBe(c.top[0]!.id);
      expect(c.match.score).toBe(c.top[0]!.score);
    }
  });

  it("is deterministic", () => {
    // showcaseCases() is cached, so rebuild through the exported pieces instead.
    const again = cases.map((c) => c.email.sentences.map((s) => attributeSentence(s.text, c.facts, names(c))));
    expect(again).toEqual(cases.map((c) => c.email.sentences.map((s) => s.factIds)));
  });

  it("keeps the email within the product's length range", () => {
    for (const c of cases) {
      expect(c.email.wordCount).toBeGreaterThanOrEqual(80);
      expect(c.email.wordCount).toBeLessThanOrEqual(140);
      expect(c.email.subject.length).toBeGreaterThan(0);
    }
  });

  it("links every claim-making sentence to facts that exist in the case", () => {
    for (const c of cases) {
      const ids = new Set(c.facts.map((f) => f.id));
      const unsourced = c.email.sentences.filter((s) => s.factIds.length === 0);
      // Only the fixed ask may stand without a source, and it must name nobody and no company.
      expect(unsourced.length).toBeLessThanOrEqual(2);
      for (const s of unsourced) {
        expect(s.text).not.toContain(c.founder.company);
        expect(s.text).not.toContain(c.persona.fullName);
        expect(s.text).not.toMatch(/\d/);
      }
      for (const s of c.email.sentences) for (const id of s.factIds) expect(ids.has(id)).toBe(true);
      // The email mentions the company, and the sentence that does so is sourced.
      const companySentences = c.email.sentences.filter((s) => s.text.includes(c.founder.company));
      expect(companySentences.length).toBeGreaterThan(0);
      for (const s of companySentences) expect(s.factIds.length).toBeGreaterThan(0);
    }
  });
});

describe("landing showcase: sentence splitting and attribution", () => {
  it("does not split on abbreviations or dotted names", () => {
    const out = splitSentences("Hi Ana,\n\nI'm a B.Tech student. I use next.js daily! Would you talk?");
    expect(out.map((s) => s.text)).toEqual(["Hi Ana,", "I'm a B.Tech student.", "I use next.js daily!", "Would you talk?"]);
    expect(out.map((s) => s.paragraph)).toEqual([0, 1, 1, 1]);
  });

  it("attributes by shared distinctive words and ignores names", () => {
    const facts: EmailFact[] = [
      { id: "U1", kind: "user", label: "Name", text: "Ana Roy", source_url: null },
      { id: "C1", kind: "company", label: "What it does", text: "Builds satellite imaging hardware for agriculture", source_url: "https://example.com" },
      { id: "F1", kind: "founder", label: "Founder", text: "Raj Mehta, Founder at Orbit", source_url: "https://example.com" },
    ];
    const n = { user: "Ana Roy", founder: "Raj Mehta", founderFirst: "Raj", company: "Orbit" };
    expect(attributeSentence("Orbit builds satellite imaging hardware.", facts, n)).toContain("C1");
    expect(attributeSentence("Would you be open to a short call?", facts, n)).toEqual([]);
  });
});

function names(c: ShowcaseCase) {
  const first = c.founder.name.split(" ")[0] ?? c.founder.name;
  return { user: c.persona.fullName, founder: c.founder.name, founderFirst: first, company: c.founder.company };
}
