import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { catalogSchema } from "@/lib/catalog/schema";
import {
  DEFAULT_WEIGHTS,
  profileIsEmpty,
  scoreMatch,
  validateWeights,
  type MatchFounder,
  type MatchProfile,
  type MatchResult,
  type MatchStartup,
  type Weights,
} from "@/lib/matching";
import { containsTerm, normalize } from "@/lib/matching/text";

// ---------------------------------------------------------------- real catalog as engine input

const root = path.resolve(import.meta.dirname, "../..");
const catalog = catalogSchema.parse(JSON.parse(readFileSync(path.join(root, "data/catalog/startups.json"), "utf8")));
const startups: MatchStartup[] = catalog.startups.map((s) => ({
  id: s.slug,
  name: s.name,
  industry: s.industry,
  tags: s.tags,
  description: s.description,
  stage: s.stage,
  hq_city: s.hq_city,
  size_band: s.size_band,
  source_url: s.website,
  evidence: s.evidence,
}));
const founders: (MatchFounder & { slug: string })[] = catalog.startups.flatMap((s) =>
  s.founders.map((f) => ({
    slug: s.slug,
    id: `${s.slug}/${f.full_name}`,
    full_name: f.full_name,
    bio: null,
    interests: [],
    background: [],
    evidence: f.evidence,
    source_urls: f.evidence.map((e) => e.source_url),
  })),
);
const bySlug = (slug: string) => startups.find((s) => s.id === slug)!;

// ---------------------------------------------------------------- fictional test profiles

const base: MatchProfile = {
  headline: "",
  skills: [],
  interests: [],
  target_roles: [],
  preferred_industries: [],
  preferred_stages: [],
  preferred_locations: [],
  preferred_company_sizes: [],
  education: [],
  experience: [],
  projects: [],
};

const PROFILES: Record<string, MatchProfile> = {
  mlEngineer: {
    ...base,
    skills: ["Python", "PyTorch", "Transformers", "NLP", "Speech recognition", "SQL"],
    interests: ["Indic languages", "Generative AI"],
    preferred_industries: ["Artificial Intelligence", "Healthtech"],
    preferred_stages: ["series_a", "series_b"],
    preferred_locations: ["Bengaluru"],
    education: [{ institution: "Sample College of Engineering", degree: "B.Tech", field: "CSE" }],
    experience: [
      { company: "Sample Labs", role: "ML Engineering Intern", summary: "Fine-tuned transformer models for Hindi speech recognition using PyTorch." },
    ],
    projects: [{ name: "Hindi ASR", description: "Speech-to-text for Hindi using deep learning.", tech: ["pytorch", "nlp"] }],
  },
  fintechFrontend: {
    ...base,
    skills: ["React", "TypeScript", "Next.js", "Node.js", "PostgreSQL"],
    interests: ["Fintech", "Personal finance"],
    preferred_industries: ["Fintech"],
    preferred_locations: ["Bangalore", "Mumbai"],
    experience: [
      { company: "Sample Payments Co", role: "Frontend Developer", summary: "Built the checkout UI for UPI payments in React." },
    ],
    projects: [{ name: "Spendwise", description: "Expense tracker that categorises bank transactions.", tech: ["react", "typescript"] }],
  },
  aerospace: {
    ...base,
    skills: ["SolidWorks", "ANSYS", "CFD", "Propulsion", "3D printing"],
    interests: ["Space tech", "Rockets"],
    preferred_industries: ["Spacetech", "Climate & EV"],
    preferred_locations: ["Hyderabad", "Chennai"],
    experience: [{ company: "Sample Aero", role: "Propulsion Intern", summary: "CFD analysis of a rocket nozzle." }],
    projects: [{ name: "Student rocketry team", description: "Designed a solid-fuel rocket motor casing.", tech: ["solidworks", "3d printing"] }],
  },
  evHardware: {
    ...base,
    skills: ["Embedded C", "Power electronics", "Battery management", "Motor control", "Arduino"],
    interests: ["Electric vehicles", "Climate tech"],
    preferred_industries: ["Climate & EV"],
    preferred_locations: ["Bengaluru", "Delhi NCR"],
    experience: [{ company: "Sample Motors", role: "Hardware Intern", summary: "Tested battery management firmware for electric scooters." }],
    projects: [{ name: "E-bike controller", description: "Motor controller for an electric bicycle.", tech: ["embedded c", "power electronics"] }],
  },
  empty: base,
};

const rank = (profile: MatchProfile) => startups.map((s) => scoreMatch(profile, s)).sort((a, b) => b.score - a.score || a.startup_id.localeCompare(b.startup_id));
const top = (profile: MatchProfile, n: number) => rank(profile).slice(0, n).map((r) => r.startup_id);
const industryOf = (slug: string) => bySlug(slug).industry;

// ---------------------------------------------------------------- ranking behaviour per profile

describe("rankings for distinct profiles (real catalog)", () => {
  it("ML/NLP engineer: AI companies rank first, Sarvam AI near the top", () => {
    const t5 = top(PROFILES.mlEngineer, 5);
    expect(t5).toContain("sarvam-ai");
    expect(t5.filter((s) => industryOf(s) === "Artificial Intelligence").length).toBeGreaterThanOrEqual(2);
    expect(t5.some((s) => industryOf(s) === "Spacetech")).toBe(false);
  });

  it("Fintech frontend developer: fintech companies dominate the top five", () => {
    const t5 = top(PROFILES.fintechFrontend, 5);
    expect(t5.filter((s) => industryOf(s) === "Fintech").length).toBeGreaterThanOrEqual(4);
    const spacetech = rank(PROFILES.fintechFrontend).filter((r) => industryOf(r.startup_id) === "Spacetech");
    expect(Math.max(...spacetech.map((r) => r.score))).toBeLessThan(25);
  });

  it("Aerospace engineer: the three spacetech companies rank first", () => {
    expect(new Set(top(PROFILES.aerospace, 3))).toEqual(new Set(["skyroot-aerospace", "agnikul-cosmos", "pixxel"]));
    const fintech = rank(PROFILES.aerospace).filter((r) => industryOf(r.startup_id) === "Fintech");
    expect(Math.max(...fintech.map((r) => r.score))).toBeLessThan(20);
  });

  it("EV hardware engineer: EV companies rank first", () => {
    const t3 = top(PROFILES.evHardware, 3);
    expect(t3.every((s) => industryOf(s) === "Climate & EV")).toBe(true);
    expect(t3).toContain("ather-energy");
  });

  it("different profiles produce different leaders", () => {
    const leaders = ["mlEngineer", "fintechFrontend", "aerospace", "evHardware"].map((k) => top(PROFILES[k], 1)[0]);
    expect(new Set(leaders).size).toBe(4);
  });

  it("an empty profile scores 0 everywhere, with low confidence and no reasons", () => {
    for (const r of rank(PROFILES.empty)) {
      expect(r.score).toBe(0);
      expect(r.confidence).toBe("low");
      expect(r.reasons).toEqual([]);
      expect(profileIsEmpty(r)).toBe(true);
    }
    expect(rank(PROFILES.empty)[0].missing).toContain("Add skills to your profile to compare them.");
  });
});

// ---------------------------------------------------------------- invariants on every pair

const allResults: { profile: MatchProfile; result: MatchResult; startup: MatchStartup }[] = Object.values(PROFILES).flatMap((profile) =>
  startups.map((startup) => ({ profile, startup, result: scoreMatch(profile, startup) })),
);

/** Items listed after "label: " in an evidence string, without quotes. */
const listedItems = (s: string) =>
  s
    .replace(/^[^:]*: /, "")
    .split(/, | and /)
    .map((x) => x.replace(/[“”]/g, "").trim())
    .filter(Boolean);

const profileText = (p: MatchProfile) =>
  normalize(
    JSON.stringify([p.skills, p.interests, p.preferred_industries, p.preferred_locations, p.preferred_stages, p.education, p.experience, p.projects]),
  );

describe("engine invariants", () => {
  it("final score is an integer in [0,100] equal to Σ weight × component score", () => {
    for (const { result } of allResults) {
      expect(Number.isInteger(result.score)).toBe(true);
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
      const sum = result.components.reduce((s, c) => s + c.weight * c.score, 0);
      expect(result.score).toBe(Math.round(sum));
      expect(result.components.map((c) => c.key)).toEqual(["skills", "industry", "experience", "interests", "projects", "preferences"]);
      for (const c of result.components) {
        expect(c.score).toBeGreaterThanOrEqual(0);
        expect(c.score).toBeLessThanOrEqual(100);
      }
    }
  });

  it("components without data on both sides score 0 and carry no evidence", () => {
    for (const { result } of allResults) {
      for (const c of result.components.filter((x) => x.status !== "scored")) {
        expect(c.score, `${result.startup_id}.${c.key}`).toBe(0);
        expect(c.evidence).toEqual([]);
      }
    }
  });

  it("every positive component has evidence, and every reason is backed by evidence", () => {
    for (const { result } of allResults) {
      for (const c of result.components.filter((x) => x.score > 0)) expect(c.evidence.length, `${result.startup_id}.${c.key}`).toBeGreaterThan(0);
      expect(result.reasons.length).toBeLessThanOrEqual(3);
      for (const r of result.reasons) {
        const comp = result.components.find((c) => c.key === r.component)!;
        expect(comp.evidence).toContainEqual(r.evidence);
      }
    }
  });

  it("evidence is grounded: user-side items appear in the profile, catalog-side quotes appear in the record", () => {
    for (const { profile, startup, result } of allResults) {
      const ptext = profileText(profile);
      const stext = normalize(JSON.stringify(startup));
      for (const c of result.components) {
        for (const ev of c.evidence) {
          if (ev.you.startsWith("preferred stages")) continue; // stage labels vs enum values; checked separately
          for (const item of listedItems(ev.you)) expect(ptext, `${startup.id}.${c.key}: "${item}" not in profile`).toContain(normalize(item));
          for (const q of ev.them.match(/“([^”]+)”/g) ?? []) {
            const inner = q.slice(1, -1).replace(/…$/, "");
            expect(stext, `${startup.id}.${c.key}: ${q} not in record`).toContain(normalize(inner));
          }
        }
      }
    }
  });

  it("is deterministic", () => {
    const s = bySlug("razorpay");
    expect(scoreMatch(PROFILES.fintechFrontend, s)).toEqual(scoreMatch(PROFILES.fintechFrontend, s));
  });

  it("confidence reflects how much of the weight had data on both sides", () => {
    for (const { result } of allResults) {
      const expected = result.coverage >= 0.75 ? "high" : result.coverage >= 0.45 ? "medium" : "low";
      expect(result.confidence).toBe(expected);
    }
  });
});

// ---------------------------------------------------------------- missing information

describe("missing information is never a match", () => {
  it("an unknown stage gets no credit and is reported", () => {
    const unknownStage = { ...bySlug("razorpay"), stage: null };
    const p = { ...base, preferred_stages: ["seed"] };
    const r = scoreMatch(p, unknownStage);
    const pref = r.components.find((c) => c.key === "preferences")!;
    expect(pref.score).toBe(0);
    expect(pref.status).toBe("no_company_data");
    expect(r.missing.join(" ")).toMatch(/funding stage is unknown/);
  });

  it("a Remote preference is not assumed to match any company", () => {
    const r = scoreMatch({ ...base, preferred_locations: ["Remote"] }, bySlug("postman"));
    expect(r.components.find((c) => c.key === "preferences")!.score).toBe(0);
    expect(r.missing.join(" ")).toMatch(/Remote preference could not be checked/);
  });

  it("founders without sourced interests produce no interest match from the founder side", () => {
    const f = founders.find((x) => x.full_name === "Nithin Kamath")!;
    const r = scoreMatch({ ...base, interests: ["Stock trading"] }, bySlug("zerodha"), f);
    const interests = r.components.find((c) => c.key === "interests")!;
    expect(interests.evidence.some((e) => e.them.includes("listed interest"))).toBe(false);
    expect(r.missing.join(" ")).toMatch(/No publicly sourced personal interests for Nithin Kamath/);
  });
});

// ---------------------------------------------------------------- founder-level common ground

describe("shared background with a founder", () => {
  it("matches an IIT Delhi graduate with Meesho's Vidit Aatrey, from the sourced claim", () => {
    const f = founders.find((x) => x.full_name === "Vidit Aatrey")!;
    const p = { ...base, education: [{ institution: "Indian Institute of Technology, Delhi" }] };
    const r = scoreMatch(p, bySlug("meesho"), f);
    const interests = r.components.find((c) => c.key === "interests")!;
    expect(interests.score).toBe(100);
    expect(interests.evidence[0].them).toMatch(/IIT Delhi/);
    expect(interests.evidence[0].source_url).toMatch(/^https:\/\//);
    // Company-level score has no founder, so no shared background.
    expect(scoreMatch(p, bySlug("meesho")).components.find((c) => c.key === "interests")!.score).toBe(0);
  });

  it("matches a former employer named in a founder's sourced career claim", () => {
    const f = founders.find((x) => x.full_name === "Abhinav Asthana")!;
    const p = { ...base, experience: [{ company: "Yahoo", role: "Software Engineer", summary: "" }] };
    const ev = scoreMatch(p, bySlug("postman"), f).components.find((c) => c.key === "interests")!.evidence;
    expect(ev.some((e) => e.you.includes("Yahoo") && /Yahoo/.test(e.them))).toBe(true);
  });

  it("does not match a different IIT, or a bare abbreviation", () => {
    const f = founders.find((x) => x.full_name === "Vidit Aatrey")!;
    for (const institution of ["IIT Bombay", "IIT"]) {
      const r = scoreMatch({ ...base, education: [{ institution }] }, bySlug("meesho"), f);
      expect(r.components.find((c) => c.key === "interests")!.score, institution).toBe(0);
    }
  });
});

// ---------------------------------------------------------------- weights

describe("weights", () => {
  it("defaults follow the specification and sum to 1", () => {
    expect(DEFAULT_WEIGHTS).toEqual({ skills: 0.25, industry: 0.2, experience: 0.2, interests: 0.15, projects: 0.1, preferences: 0.1 });
    expect(() => validateWeights(DEFAULT_WEIGHTS)).not.toThrow();
  });

  it("rejects weights that do not sum to 1, are negative or have unknown keys", () => {
    expect(() => validateWeights({ ...DEFAULT_WEIGHTS, skills: 0.5 })).toThrow(/sum to 1/);
    expect(() => validateWeights({ ...DEFAULT_WEIGHTS, skills: -0.25, industry: 0.7 })).toThrow(/Invalid weight/);
    expect(() => validateWeights({ ...DEFAULT_WEIGHTS, extra: 0 } as unknown as Weights)).toThrow(/Unknown weight/);
  });

  it("custom weights are applied: skills-only weighting returns the skills score", () => {
    const skillsOnly: Weights = { skills: 1, industry: 0, experience: 0, interests: 0, projects: 0, preferences: 0 };
    const r = scoreMatch(PROFILES.mlEngineer, bySlug("sarvam-ai"), null, skillsOnly);
    expect(r.score).toBe(r.components.find((c) => c.key === "skills")!.score);
    expect(r.weights).toEqual(skillsOnly);
  });
});

describe("generic words do not create industry matches", () => {
  it("a deep-learning project is not edtech, and continuous delivery is not logistics", () => {
    const p = {
      ...base,
      projects: [{ name: "ASR", description: "Speech recognition using deep learning, shipped with continuous delivery.", tech: [] }],
    };
    for (const slug of ["unacademy", "physics-wallah", "delhivery", "porter"]) {
      const r = scoreMatch(p, bySlug(slug));
      expect(r.components.find((c) => c.key === "projects")!.score, slug).toBe(0);
      expect(r.components.find((c) => c.key === "industry")!.score, slug).toBe(0);
    }
  });
});

describe("text matching", () => {
  it("matches whole words and simple plurals only", () => {
    expect(containsTerm("Develops large language models", "large language model")).toBe(true);
    expect(containsTerm("An API platform", "apis")).toBe(false);
    expect(containsTerm("APIs and SDKs", "api")).toBe(true);
    expect(containsTerm("Google Cloud", "go")).toBe(false);
    expect(containsTerm("3D-printed engines", "3d printed")).toBe(true);
    expect(containsTerm("Next.js and C++", "next.js")).toBe(true);
    expect(containsTerm("Launched in 2015", "launch")).toBe(false);
  });
});
