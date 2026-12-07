import { describe, expect, it } from "vitest";
import { basicsSchema, preferencesSchema, skillsSchema } from "@/lib/validation/profile";
import { discoverFiltersSchema } from "@/lib/validation/discover";
import { countWords, hostname, initials, sanitizeSearch } from "@/lib/text";
import { sameValue } from "@/lib/equal";

describe("basicsSchema", () => {
  const base = { full_name: "Asha Rao", education: [], experience: [] };

  it("turns empty URLs into null and is idempotent (client output re-parsed on the server)", () => {
    const once = basicsSchema.parse({ ...base, linkedin_url: "", github_url: "  ", portfolio_url: null });
    expect(once.linkedin_url).toBeNull();
    expect(once.github_url).toBeNull();
    const twice = basicsSchema.parse(once);
    expect(twice).toEqual(once);
  });

  it("rejects non-http URLs", () => {
    const r = basicsSchema.safeParse({ ...base, linkedin_url: "javascript:alert(1)", github_url: "", portfolio_url: "" });
    expect(r.success).toBe(false);
  });

  it("requires a name and an institution for each education entry", () => {
    expect(basicsSchema.safeParse({ ...base, full_name: "A", linkedin_url: "", github_url: "", portfolio_url: "" }).success).toBe(false);
    const r = basicsSchema.safeParse({
      ...base,
      linkedin_url: "",
      github_url: "",
      portfolio_url: "",
      education: [{ institution: "", degree: "B.Tech" }],
    });
    expect(r.success).toBe(false);
  });
});

describe("skillsSchema", () => {
  it("de-duplicates tags and keeps project URLs optional", () => {
    const r = skillsSchema.parse({
      skills: ["React", "React", "Go"],
      projects: [{ name: "CLI", url: "" }],
      achievements: [],
      interests: [],
    });
    expect(r.skills).toEqual(["React", "Go"]);
    expect(r.projects[0].url).toBeNull();
    expect(skillsSchema.parse(r)).toEqual(r);
  });

  it("rejects blank achievements", () => {
    expect(skillsSchema.safeParse({ skills: [], projects: [], achievements: [""], interests: [] }).success).toBe(false);
  });
});

describe("preferencesSchema", () => {
  it("only accepts known industries, stages and sizes", () => {
    const ok = { target_roles: [], preferred_industries: ["Fintech"], preferred_stages: ["seed"], preferred_locations: [], preferred_company_sizes: ["11-50"] };
    expect(preferencesSchema.safeParse(ok).success).toBe(true);
    expect(preferencesSchema.safeParse({ ...ok, preferred_industries: ["Crypto Casino"] }).success).toBe(false);
    expect(preferencesSchema.safeParse({ ...ok, preferred_stages: ["unicorn"] }).success).toBe(false);
  });
});

describe("discoverFiltersSchema", () => {
  it("drops invalid filter values instead of failing the page", () => {
    expect(discoverFiltersSchema.parse({ industry: "Nope", stage: "seed", city: "Atlantis", size: "11-50" })).toEqual({
      industry: undefined,
      stage: "seed",
      city: undefined,
      size: "11-50",
      q: undefined,
    });
  });
});

describe("text helpers", () => {
  it("counts words across whitespace and newlines", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("  Hi Meera,\n\nI'm Riya.  ")).toBe(4);
  });
  it("builds initials and hostnames safely", () => {
    expect(initials("Riya Sharma")).toBe("RS");
    expect(initials(null)).toBe("?");
    expect(hostname("https://www.example.com/a")).toBe("example.com");
    expect(hostname("not a url")).toBe("not a url");
  });
});

describe("sanitizeSearch", () => {
  it("strips characters that would break or widen a PostgREST or() filter", () => {
    expect(sanitizeSearch("a,b(c)*")).toBe("a b c");
    expect(sanitizeSearch("100%_")).toBe("100");
    expect(sanitizeSearch('x"),name.ilike.*')).toBe("x name.ilike.");
    expect(sanitizeSearch("  Kirana   OS ")).toBe("Kirana OS");
    expect(sanitizeSearch("Zepto & Co.")).toBe("Zepto & Co.");
    expect(sanitizeSearch("बेंगलुरु")).toBe("बेंगलुरु");
  });
});

describe("sameValue (provenance change detection)", () => {
  it("ignores object key order, as jsonb reorders keys", () => {
    expect(sameValue([{ end: "2026", institution: "RVCE", grade: "" }], [{ institution: "RVCE", end: "2026" }])).toBe(true);
  });
  it("treats null, undefined and empty string as equal", () => {
    expect(sameValue(null, "")).toBe(true);
    expect(sameValue(undefined, null)).toBe(true);
    expect(sameValue(null, "x")).toBe(false);
  });
  it("detects real changes", () => {
    expect(sameValue(["a", "b"], ["b", "a"])).toBe(false);
    expect(sameValue([{ company: "A" }], [{ company: "B" }])).toBe(false);
    expect(sameValue("Aditi", "Aditi V.")).toBe(false);
  });
});
