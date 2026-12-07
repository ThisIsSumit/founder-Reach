import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FIELD_EVIDENCE, catalogSchema, checkKey, verificationReportSchema } from "@/lib/catalog/schema";
import { excerptFound, linkPresent, pageText } from "@/lib/catalog/verify";

const root = path.resolve(import.meta.dirname, "../..");
const catalog = catalogSchema.parse(JSON.parse(readFileSync(path.join(root, "data/catalog/startups.json"), "utf8")));

describe("catalog dataset (data/catalog/startups.json)", () => {
  const founders = catalog.startups.flatMap((s) => s.founders.map((f) => ({ startup: s.slug, ...f })));

  it("has 30–50 startups and 10–20 researched founders", () => {
    expect(catalog.startups.length).toBeGreaterThanOrEqual(30);
    expect(catalog.startups.length).toBeLessThanOrEqual(50);
    expect(founders.length).toBeGreaterThanOrEqual(10);
    expect(founders.length).toBeLessThanOrEqual(20);
  });

  it("has unique slugs, domains and founder names per startup", () => {
    const slugs = catalog.startups.map((s) => s.slug);
    const domains = catalog.startups.map((s) => s.domain);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(domains).size).toBe(domains.length);
    for (const s of catalog.startups) {
      const names = s.founders.map((f) => f.full_name);
      expect(new Set(names).size, s.slug).toBe(names.length);
    }
  });

  it("uses a website on the startup's own domain", () => {
    for (const s of catalog.startups) {
      const host = new URL(s.website).hostname.replace(/^www\./, "");
      expect(host === s.domain || host.endsWith(`.${s.domain}`), `${s.slug}: ${host} vs ${s.domain}`).toBe(true);
    }
  });

  it("backs every known field with evidence of the matching kind", () => {
    for (const s of catalog.startups) {
      const kinds = new Set(s.evidence.map((e) => e.field));
      for (const [field, allowed] of Object.entries(FIELD_EVIDENCE)) {
        const value = s[field as keyof typeof s];
        if (value === null) continue;
        expect(allowed.some((k) => kinds.has(k)), `${s.slug}.${field} has no ${allowed.join("/")} evidence`).toBe(true);
      }
    }
  });

  it("gives every founder identity evidence and contact provenance", () => {
    for (const f of founders) {
      const label = `${f.startup}/${f.full_name}`;
      expect(f.evidence.some((e) => e.field === "designation" || e.field === "founded"), label).toBe(true);
      expect(f.contact.sources_checked.length, label).toBeGreaterThan(0);
      // An email may only be listed together with the page that publishes it.
      if (f.contact.public_email) expect(f.contact.email_source_url, label).not.toBeNull();
      for (const link of [f.linkedin, f.website]) if (link) expect(link.linked_from, label).not.toBe(link.url);
    }
  });

  it("is fully covered by the committed verification report", () => {
    const report = verificationReportSchema.parse(JSON.parse(readFileSync(path.join(root, "data/catalog/verification.json"), "utf8")));
    const checked = new Set(report.checks.map((c) => checkKey(c.source_url, c.excerpt)));
    for (const s of catalog.startups) {
      for (const e of [...s.evidence, ...s.founders.flatMap((f) => f.evidence)]) {
        expect(checked.has(checkKey(e.source_url, e.excerpt)), `${s.slug}: unchecked excerpt "${e.excerpt.slice(0, 40)}"`).toBe(true);
      }
    }
  });
});

describe("pageText", () => {
  it("drops scripts, styles, comments and tags, and decodes entities", () => {
    const html = `<style>p{}</style><script>var x = "<p>hidden</p>";</script><!-- note --><p>Tom &amp; Jerry&#39;s&nbsp;<b>shop</b></p>`;
    expect(pageText(html).trim()).toBe("Tom & Jerry's shop");
  });

  it("handles '>' inside quoted attribute values", () => {
    const html = `<span data-mw='{"a":"x > y"}'>Visible</span> text`;
    expect(pageText(html).trim()).toBe("Visible text");
  });

  it("removes Wikipedia citation and note markers, including spaced ones", () => {
    const html = `Founded in 2012<sup>[ 4 ]</sup> in Bangalore<sup>[12]</sup>, Ltd <sup>[ a ]</sup> grew<sup>[citation needed]</sup>.`;
    expect(excerptFound("Founded in 2012 in Bangalore, Ltd grew.", pageText(html))).toBe(true);
  });
});

describe("excerptFound", () => {
  it("ignores case, punctuation and quote style", () => {
    expect(excerptFound("India’s leading “platform”", "We are INDIA'S leading \"platform\" today")).toBe(true);
  });

  it("rejects text that is not on the page", () => {
    expect(excerptFound("founded in 2015", "founded in 2014")).toBe(false);
  });

  it("rejects excerpts too short to be meaningful", () => {
    expect(excerptFound("2014", "Founded 2014")).toBe(false);
  });
});

describe("linkPresent", () => {
  const html = `<a href="https://www.linkedin.com/in/someone/">LinkedIn</a>`;

  it("matches ignoring scheme, www and trailing slash", () => {
    expect(linkPresent("https://linkedin.com/in/someone", html)).toBe(true);
  });

  it("does not match a different profile", () => {
    expect(linkPresent("https://www.linkedin.com/in/someone-else/", html)).toBe(false);
  });

  it("does not accept a profile whose URL is only a prefix of the linked one", () => {
    const other = `<script>{"url":"https:\\/\\/www.linkedin.com\\/in\\/someone-else"}</script>`;
    expect(linkPresent("https://www.linkedin.com/in/someone", other)).toBe(false);
    expect(linkPresent("https://www.linkedin.com/in/someone-else", other)).toBe(true);
  });
});
