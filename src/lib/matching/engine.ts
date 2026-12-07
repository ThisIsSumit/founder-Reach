/**
 * Deterministic, explainable matching between a user's profile and a startup
 * (optionally one of its founders).
 *
 *   final = Σ weight[c] × score[c]      (each score[c] ∈ [0, 100], Σ weight = 1)
 *
 * Rules:
 * - A component only scores when both sides have something to compare. Missing data
 *   scores 0 and is listed in `missing`; it is never assumed to match.
 * - Every point comes with evidence: the user's words and the catalog words (with
 *   their public source) that matched.
 * - Pure function: same inputs → same output. No I/O, no randomness, no AI.
 */
import { containsTerm, findTerms, humanList, normalize, quote } from "./text";
import {
  ADJACENT_INDUSTRIES,
  CITY_ALIASES,
  INDUSTRY_TERMS,
  INSTITUTION_ABBREVIATIONS,
  INTEREST_SYNONYMS,
  TECH_AREAS,
  type TechArea,
} from "./taxonomy";
import { ALGORITHM_VERSION, COMPONENT_LABELS, DEFAULT_WEIGHTS, validateWeights } from "./weights";
import type {
  ComponentKey,
  ComponentResult,
  ComponentStatus,
  Confidence,
  MatchEvidence,
  MatchFounder,
  MatchProfile,
  MatchReason,
  MatchResult,
  MatchStartup,
  Weights,
} from "./types";

// ---------------------------------------------------------------- catalog side

type Snippet = { text: string; label: string; source_url: string | null; kind: "tag" | "claim" | "description" };
type AreaHit = { area: TechArea; term: string; snippet: Snippet };

const STAGE_LABELS: Record<string, string> = {
  idea: "Idea",
  pre_seed: "Pre-seed",
  seed: "Seed",
  series_a: "Series A",
  series_b: "Series B",
  series_c_plus: "Series C+",
  public: "Public",
  bootstrapped: "Bootstrapped",
};

/** Text we may match against: curated tags, sourced claims and the description, in that order. */
function companySnippets(s: MatchStartup): Snippet[] {
  return [
    ...s.tags.map((t): Snippet => ({ text: t, label: `tag ${quote(t)}`, source_url: s.source_url, kind: "tag" })),
    ...s.evidence
      .filter((e) => e.field === "what_it_does" || e.field === "other")
      .map((e): Snippet => ({ text: e.claim, label: `sourced claim ${quote(e.claim)}`, source_url: e.source_url, kind: "claim" })),
    { text: s.description, label: "its description", source_url: s.source_url, kind: "description" },
  ];
}

const describeHit = (term: string, snip: Snippet) =>
  snip.kind === "tag" ? snip.label : `${quote(term)} in ${snip.label}`;

function detectAreas(snippets: Snippet[]): AreaHit[] {
  const hits: AreaHit[] = [];
  for (const area of TECH_AREAS) {
    for (const snippet of snippets) {
      const term = area.companyTerms.find((t) => containsTerm(snippet.text, t));
      if (term) {
        hits.push({ area, term, snippet });
        break;
      }
    }
  }
  return hits;
}

// ---------------------------------------------------------------- user side

/** Short terms that are ordinary English words; only trusted in explicit skill/tech lists, not in prose. */
const AMBIGUOUS_IN_PROSE = new Set(["go", "rust", "spring", "express", "swift", "dart", "git", "cli", "ev", "qa", "ai", "ml", "cad"]);
const proseTerms = (terms: readonly string[]) => terms.filter((t) => !AMBIGUOUS_IN_PROSE.has(t));

/** Items of an explicit list (skills, project tech) that belong to an area. Returns the user's own wording. */
const listItemsInArea = (items: string[], area: TechArea) =>
  items.filter((item) => area.userTerms.some((t) => containsTerm(item, t)));

const uniqueCI = (xs: string[]) => {
  const seen = new Set<string>();
  return xs.filter((x) => {
    const k = normalize(x);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

function canonicalCity(value: string): string | null {
  const n = normalize(value);
  if (CITY_ALIASES[n]) return CITY_ALIASES[n];
  const key = Object.keys(CITY_ALIASES).find((k) => containsTerm(n, k));
  return key ? CITY_ALIASES[key] : null;
}

/** "IIT Delhi" ⇄ "Indian Institute of Technology Delhi". Bare abbreviations ("IIT") are not distinctive enough. */
function institutionForms(name: string): string[] {
  const n = normalize(name).replace(/^the /, "");
  const forms = new Set([n]);
  for (const [abbr, full] of INSTITUTION_ABBREVIATIONS) {
    if (n.includes(full)) forms.add(n.replace(full, abbr));
    if (containsTerm(n, abbr)) forms.add(n.replace(new RegExp(String.raw`\b${abbr}\b`), full));
  }
  return [...forms].filter((f) => f.split(" ").length >= 2 && f.length >= 6);
}

const GENERIC_EMPLOYERS = new Set(["freelance", "freelancer", "self employed", "personal", "independent", "startup", "stealth", "various", "confidential"]);

// ---------------------------------------------------------------- components

type Candidate = { text: string; evidence: MatchEvidence };
type Partial = { score: number; status: ComponentStatus; summary: string; evidence: MatchEvidence[]; reasons: Candidate[]; missing: string[] };

const scored = (p: Omit<Partial, "status">): Partial => ({ ...p, status: "scored" });
const noData = (status: Exclude<ComponentStatus, "scored">, summary: string, missing: string[]): Partial => ({
  score: 0,
  status,
  summary,
  evidence: [],
  reasons: [],
  missing,
});

type Ctx = { profile: MatchProfile; startup: MatchStartup; founder: MatchFounder | null; snippets: Snippet[]; areas: AreaHit[] };

function scoreSkills({ profile, startup, snippets, areas }: Ctx): Partial {
  const skills = uniqueCI(profile.skills);
  if (skills.length === 0) return noData("no_user_data", "Your profile lists no skills.", ["Add skills to your profile to compare them."]);

  const evidence: MatchEvidence[] = [];
  const reasons: Candidate[] = [];
  let units = 0;
  const explained = new Set<string>();
  for (const hit of areas) {
    const mine = listItemsInArea(skills, hit.area);
    if (mine.length === 0) continue;
    units += mine.length >= 2 ? 1 : 0.7;
    mine.forEach((m) => explained.add(normalize(m)));
    const ev = { you: `skills: ${humanList(mine, 4)}`, them: describeHit(hit.term, hit.snippet), source_url: hit.snippet.source_url };
    evidence.push(ev);
    reasons.push({ text: `Your ${humanList(mine)} skills fit ${startup.name}'s work in ${hit.area.label}.`, evidence: ev });
  }

  // A skill named verbatim in the company's own wording (e.g. "Kubernetes"), not already covered above.
  const direct = skills
    .filter((sk) => !explained.has(normalize(sk)) && normalize(sk).length >= 3 && !AMBIGUOUS_IN_PROSE.has(normalize(sk)))
    .map((sk) => ({ sk, snip: snippets.find((s) => containsTerm(s.text, sk)) }))
    .filter((d): d is { sk: string; snip: Snippet } => Boolean(d.snip))
    .slice(0, 2);
  for (const { sk, snip } of direct) {
    units += 0.5;
    const ev = { you: `skills: ${sk}`, them: describeHit(sk, snip), source_url: snip.source_url };
    evidence.push(ev);
    reasons.push({ text: `${startup.name}'s sources mention ${sk}, which is on your skills list.`, evidence: ev });
  }

  if (areas.length === 0 && direct.length === 0) {
    return noData("no_company_data", `Public sources don't describe ${startup.name}'s technical work.`, [
      `Public sources don't describe ${startup.name}'s technical stack or engineering focus.`,
    ]);
  }
  const denominator = Math.min(Math.max(areas.length, 1), 3);
  const score = Math.round(Math.min(1, units / denominator) * 100);
  const areaNames = humanList(areas.map((a) => a.area.label));
  return scored({
    score,
    summary:
      evidence.length > 0
        ? `${evidence.length} match${evidence.length === 1 ? "" : "es"} between your skills and the work its sources describe (${areaNames}).`
        : `None of your skills relate to the work its sources describe (${areaNames}).`,
    evidence,
    reasons,
    missing: [],
  });
}

function industryHitsIn(texts: { text: string; where: string }[], industry: string) {
  const terms = proseTerms(INDUSTRY_TERMS[industry] ?? []);
  return texts.flatMap(({ text, where }) => {
    const found = findTerms(text, terms);
    return found.length ? [{ where, found }] : [];
  });
}

const experienceTexts = (p: MatchProfile) =>
  p.experience.map((e) => ({ text: `${e.role} ${e.company} ${e.summary ?? ""}`, where: `${e.role} at ${e.company}` }));
const projectTexts = (p: MatchProfile) =>
  p.projects.map((pr) => ({ text: `${pr.name} ${pr.description ?? ""} ${(pr.tech ?? []).join(" ")}`, where: `project ${pr.name}` }));

function scoreIndustry({ profile, startup }: Ctx): Partial {
  const ind = startup.industry;
  const prefs = profile.preferred_industries;
  const exp = industryHitsIn(experienceTexts(profile), ind);
  const proj = industryHitsIn(projectTexts(profile), ind);
  const adjacent = prefs.filter((p) => p !== ind && (ADJACENT_INDUSTRIES[ind]?.includes(p) || ADJACENT_INDUSTRIES[p]?.includes(ind)));

  if (prefs.length === 0 && profile.experience.length === 0 && profile.projects.length === 0) {
    return noData("no_user_data", "No preferred industries, experience or projects to compare.", [
      "Choose preferred industries in your profile.",
    ]);
  }

  const evidence: MatchEvidence[] = [];
  const reasons: Candidate[] = [];
  const them = `industry “${ind}”`;
  let score = 0;
  const parts: string[] = [];
  if (prefs.includes(ind)) {
    score = 100;
    const ev = { you: `preferred industries: ${ind}`, them, source_url: startup.source_url };
    evidence.push(ev);
    reasons.push({ text: `${startup.name} is in ${ind}, one of your preferred industries.`, evidence: ev });
    parts.push("in your preferred industries");
  }
  if (exp.length) {
    score = Math.max(score, 70);
    const ev = { you: `${exp[0].where}: ${humanList(exp[0].found.map((f) => quote(f)))}`, them, source_url: startup.source_url };
    evidence.push(ev);
    reasons.push({ text: `Your work as ${exp[0].where} touched ${ind.toLowerCase()} (${humanList(exp[0].found)}).`, evidence: ev });
    parts.push("related to your work experience");
  }
  if (proj.length) {
    score = Math.max(score, 55);
    const ev = { you: `${proj[0].where}: ${humanList(proj[0].found.map((f) => quote(f)))}`, them, source_url: startup.source_url };
    evidence.push(ev);
    reasons.push({ text: `Your ${proj[0].where} relates to ${ind.toLowerCase()} (${humanList(proj[0].found)}).`, evidence: ev });
    parts.push("related to your projects");
  }
  if (adjacent.length && score < 40) {
    score = 40;
    const ev = { you: `preferred industries: ${humanList(adjacent)}`, them, source_url: startup.source_url };
    evidence.push(ev);
    reasons.push({ text: `${ind} is adjacent to ${humanList(adjacent)}, which you prefer.`, evidence: ev });
    parts.push(`adjacent to ${humanList(adjacent)}`);
  }
  return scored({
    score,
    summary: parts.length ? `${ind}: ${parts.join("; ")}.` : `${ind} is not among your preferences, experience or projects.`,
    evidence,
    reasons,
    missing: [],
  });
}

function scoreWork(
  entries: { text: string; where: string; list: string[] }[],
  ctx: Ctx,
  points: { area: number; industry: number },
  noun: string,
): { score: number; evidence: MatchEvidence[]; reasons: Candidate[] } {
  const terms = proseTerms(INDUSTRY_TERMS[ctx.startup.industry] ?? []);
  const results = entries.map((e) => {
    const areaHits = ctx.areas
      .map((h) => ({ h, mine: uniqueCI([...listItemsInArea(e.list, h.area), ...findTerms(e.text, proseTerms(h.area.userTerms))]) }))
      .filter((x) => x.mine.length > 0);
    const ind = findTerms(e.text, terms);
    return { e, areaHits, ind, score: (areaHits.length ? points.area : 0) + (ind.length ? points.industry : 0) };
  });
  const relevant = results.filter((r) => r.score > 0).sort((a, b) => b.score - a.score);
  if (relevant.length === 0) return { score: 0, evidence: [], reasons: [] };

  const evidence: MatchEvidence[] = [];
  const reasons: Candidate[] = [];
  for (const r of relevant.slice(0, 3)) {
    const a = r.areaHits[0];
    if (a) {
      const ev = { you: `${r.e.where}: ${humanList(a.mine)}`, them: describeHit(a.h.term, a.h.snippet), source_url: a.h.snippet.source_url };
      evidence.push(ev);
      reasons.push({ text: `Your ${noun} ${r.e.where} used ${humanList(a.mine)}, relevant to ${ctx.startup.name}'s ${a.h.area.label}.`, evidence: ev });
    } else {
      const ev = { you: `${r.e.where}: ${humanList(r.ind.map((f) => quote(f)))}`, them: `industry “${ctx.startup.industry}”`, source_url: ctx.startup.source_url };
      evidence.push(ev);
      reasons.push({ text: `Your ${noun} ${r.e.where} involved ${humanList(r.ind)}, close to ${ctx.startup.name}'s industry.`, evidence: ev });
    }
  }
  const score = Math.min(100, relevant[0].score + 15 * (relevant.length - 1));
  return { score, evidence, reasons };
}

function scoreExperience(ctx: Ctx): Partial {
  const { profile } = ctx;
  if (profile.experience.length === 0) {
    return noData("no_user_data", "Your profile lists no work experience.", ["Add work experience (internships count) to your profile."]);
  }
  const entries = profile.experience.map((e) => ({ text: `${e.role} ${e.company} ${e.summary ?? ""}`, where: `${e.role} at ${e.company}`, list: [] }));
  const r = scoreWork(entries, ctx, { area: 60, industry: 40 }, "role as");
  return scored({
    ...r,
    summary: r.evidence.length
      ? `${r.evidence.length} of your ${profile.experience.length} experience entr${profile.experience.length === 1 ? "y relates" : "ies relate"} to its work or industry.`
      : "None of your experience entries relate to its described work or industry.",
    missing: [],
  });
}

function scoreProjects(ctx: Ctx): Partial {
  const { profile } = ctx;
  if (profile.projects.length === 0) return noData("no_user_data", "Your profile lists no projects.", ["Add projects to your profile."]);
  const entries = profile.projects.map((p) => ({ text: `${p.name} ${p.description ?? ""}`, where: p.name, list: p.tech ?? [] }));
  const r = scoreWork(entries, ctx, { area: 70, industry: 30 }, "project");
  return scored({
    ...r,
    summary: r.evidence.length
      ? `${r.evidence.length} of your ${profile.projects.length} project${profile.projects.length === 1 ? "" : "s"} relate${profile.projects.length === 1 ? "s" : ""} to its work or industry.`
      : "None of your projects relate to its described work or industry.",
    missing: [],
  });
}

function sharedBackground(profile: MatchProfile, founder: MatchFounder): MatchEvidence[] {
  const snippets = [
    ...founder.evidence.map((e) => ({ text: e.claim, source_url: e.source_url as string | null })),
    ...founder.background.map((b) => ({ text: `${b.title} ${b.org}`, source_url: b.source_url ?? founder.source_urls[0] ?? null })),
    ...(founder.bio ? [{ text: founder.bio, source_url: founder.source_urls[0] ?? null }] : []),
  ];
  const out: MatchEvidence[] = [];
  for (const ed of profile.education) {
    for (const form of institutionForms(ed.institution)) {
      const snip = snippets.find((s) => containsTerm(s.text, form));
      if (snip) {
        out.push({ you: `education: ${ed.institution}`, them: `${founder.full_name}: ${quote(snip.text, 90)}`, source_url: snip.source_url });
        break;
      }
    }
  }
  for (const ex of profile.experience) {
    const company = normalize(ex.company);
    if (company.length < 3 || GENERIC_EMPLOYERS.has(company)) continue;
    const snip = snippets.find((s) => containsTerm(s.text, company));
    if (snip) out.push({ you: `experience: ${ex.role} at ${ex.company}`, them: `${founder.full_name}: ${quote(snip.text, 90)}`, source_url: snip.source_url });
  }
  return out;
}

function topicMatches(interest: string, ctx: Ctx): { them: string; source_url: string | null } | null {
  const n = normalize(interest);
  const forms = [interest, ...(INTEREST_SYNONYMS[n] ?? [])];
  for (const snip of ctx.snippets) {
    const f = forms.find((x) => containsTerm(snip.text, x));
    if (f) return { them: describeHit(f, snip), source_url: snip.source_url };
  }
  const ind = ctx.startup.industry;
  if (normalize(ind) === n || (INDUSTRY_TERMS[ind] ?? []).some((t) => forms.some((f) => normalize(f) === normalize(t)))) {
    return { them: `industry “${ind}”`, source_url: ctx.startup.source_url };
  }
  const area = ctx.areas.find((h) => forms.some((f) => h.area.userTerms.includes(normalize(f))));
  if (area) return { them: describeHit(area.term, area.snippet), source_url: area.snippet.source_url };
  return null;
}

function interestSummary(topicCount: number, sharedWith: string | null) {
  const parts = [];
  if (topicCount) parts.push(`${topicCount} of your interests ${topicCount === 1 ? "matches" : "match"} its focus`);
  if (sharedWith) parts.push(`shared background with ${sharedWith}`);
  if (!parts.length) parts.push("a listed interest matches yours");
  const text = parts.join("; ");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

function scoreInterests(ctx: Ctx): Partial {
  const { profile, startup, founder } = ctx;
  const interests = uniqueCI(profile.interests);
  const background = founder ? sharedBackground(profile, founder) : [];
  const missing: string[] = [];
  if (founder && founder.interests.length === 0) missing.push(`No publicly sourced personal interests for ${founder.full_name}.`);
  if (interests.length === 0 && background.length === 0) {
    return noData("no_user_data", "Your profile lists no interests.", ["Add interests to your profile.", ...missing]);
  }

  const evidence: MatchEvidence[] = [];
  const reasons: Candidate[] = [];
  let score = 0;

  for (const ev of background) {
    evidence.push(ev);
    reasons.push({ text: `You share background with ${founder!.full_name} (${ev.you.replace(/^[a-z]+: /, "")}).`, evidence: ev });
    score = 100;
  }
  if (founder) {
    for (const fi of founder.interests) {
      const mine = interests.find((ui) => {
        const a = normalize(ui);
        const b = normalize(fi);
        return a === b || containsTerm(a, b) || containsTerm(b, a) || (INTEREST_SYNONYMS[a] ?? []).some((s) => containsTerm(b, s));
      });
      if (mine) {
        const ev = { you: `interests: ${mine}`, them: `${founder.full_name}'s listed interest ${quote(fi)}`, source_url: founder.source_urls[0] ?? null };
        evidence.push(ev);
        reasons.push({ text: `${founder.full_name}'s listed interests include ${fi}, like yours.`, evidence: ev });
        score = 100;
      }
    }
  }
  const topics = interests.flatMap((ui) => {
    const m = topicMatches(ui, ctx);
    return m ? [{ ui, ...m }] : [];
  });
  for (const t of topics) {
    const ev = { you: `interests: ${t.ui}`, them: t.them, source_url: t.source_url };
    evidence.push(ev);
    reasons.push({ text: `Your interest in ${t.ui} matches ${startup.name}'s focus (${t.them}).`, evidence: ev });
  }
  const topicScore = [0, 60, 85][topics.length] ?? 100;
  score = Math.max(score, topicScore);

  return scored({
    score,
    summary:
      evidence.length > 0
        ? interestSummary(topics.length, background.length ? founder!.full_name : null)
        : `None of your ${interests.length} interests appear in its sources.`,
    evidence,
    reasons,
    missing,
  });
}

type PrefCheck = { ok: boolean | "unknown"; candidate?: Candidate; missing?: string };

/** One preference check: unknown company value → "unknown" (never a match). */
function prefCheck(
  wanted: boolean,
  actual: string | null,
  matches: (v: string) => boolean,
  describe: { you: string; them: string; reason: string; missing: string },
  source_url: string,
): PrefCheck | null {
  if (!wanted) return null;
  if (!actual) return { ok: "unknown", missing: describe.missing };
  if (!matches(actual)) return { ok: false };
  return { ok: true, candidate: { text: describe.reason, evidence: { you: describe.you, them: describe.them, source_url } } };
}

function scorePreferences({ profile, startup }: Ctx): Partial {
  const stage = startup.stage ? (STAGE_LABELS[startup.stage] ?? startup.stage) : "";
  // Canonical city → the user's own wording (e.g. "Bengaluru" → "Bangalore").
  const cities = new Map<string, string>();
  for (const loc of profile.preferred_locations) {
    const city = canonicalCity(loc);
    if (city && !cities.has(city)) cities.set(city, loc);
  }
  const wantsRemoteOnly = cities.size === 0 && profile.preferred_locations.some((l) => containsTerm(l, "remote"));

  const checks = [
    prefCheck(
      profile.preferred_stages.length > 0,
      startup.stage,
      (v) => profile.preferred_stages.includes(v),
      {
        you: `preferred stages: ${stage}`,
        them: `stage ${stage}`,
        reason: `${startup.name}'s stage (${stage}) is one you prefer.`,
        missing: `${startup.name}'s funding stage is unknown, so your stage preference could not be checked.`,
      },
      startup.source_url,
    ),
    prefCheck(
      cities.size > 0,
      startup.hq_city,
      (v) => cities.has(v),
      {
        you: `preferred locations: ${cities.get(startup.hq_city ?? "") ?? startup.hq_city}`,
        them: `headquarters ${startup.hq_city}`,
        reason: `${startup.name} is based in ${startup.hq_city}, one of your preferred locations.`,
        missing: `${startup.name}'s headquarters city is unknown.`,
      },
      startup.source_url,
    ),
    wantsRemoteOnly
      ? { ok: "unknown" as const, missing: "Public sources don't say whether roles are remote, so your Remote preference could not be checked." }
      : null,
    prefCheck(
      profile.preferred_company_sizes.length > 0,
      startup.size_band,
      (v) => profile.preferred_company_sizes.includes(v),
      {
        you: `preferred sizes: ${startup.size_band}`,
        them: `team size ${startup.size_band}`,
        reason: `${startup.name}'s team size (${startup.size_band}) is one you prefer.`,
        missing: `${startup.name}'s team size is unknown.`,
      },
      startup.source_url,
    ),
  ].filter((c): c is PrefCheck => c !== null);

  if (checks.length === 0) {
    return noData("no_user_data", "You haven't set stage, location or company-size preferences.", [
      "Set stage, location or company-size preferences in your profile.",
    ]);
  }
  const met = checks.filter((c) => c.ok === true).length;
  const unknown = checks.filter((c) => c.ok === "unknown").length;
  const reasons = checks.flatMap((c) => (c.candidate ? [c.candidate] : []));
  const unknownNote = unknown ? `; ${unknown} unknown from public sources (not counted as a match)` : "";
  return {
    score: Math.round((100 * met) / checks.length),
    status: unknown === checks.length ? "no_company_data" : "scored",
    summary: `${met} of ${checks.length} preference${checks.length === 1 ? "" : "s"} met${unknownNote}.`,
    evidence: reasons.map((r) => r.evidence),
    reasons,
    missing: checks.flatMap((c) => (c.missing ? [c.missing] : [])),
  };
}

const SCORERS: Record<ComponentKey, (ctx: Ctx) => Partial> = {
  skills: scoreSkills,
  industry: scoreIndustry,
  experience: scoreExperience,
  interests: scoreInterests,
  projects: scoreProjects,
  preferences: scorePreferences,
};

// ---------------------------------------------------------------- public API

export function confidenceFor(coverage: number): Confidence {
  if (coverage >= 0.75) return "high";
  if (coverage >= 0.45) return "medium";
  return "low";
}

export function scoreMatch(
  profile: MatchProfile,
  startup: MatchStartup,
  founder: MatchFounder | null = null,
  weights: Weights = DEFAULT_WEIGHTS,
): MatchResult {
  validateWeights(weights);
  const snippets = companySnippets(startup);
  const ctx: Ctx = { profile, startup, founder, snippets, areas: detectAreas(snippets) };

  const parts = (Object.keys(SCORERS) as ComponentKey[]).map((key) => ({ key, part: SCORERS[key](ctx) }));
  const components: ComponentResult[] = parts.map(({ key, part }) => {
    const score = Math.max(0, Math.min(100, Math.round(part.score)));
    return {
      key,
      label: COMPONENT_LABELS[key],
      weight: weights[key],
      score,
      contribution: weights[key] * score,
      status: part.status,
      summary: part.summary,
      evidence: part.evidence,
    };
  });

  // Strongest reasons first: by the component's contribution, one per component, then fill.
  const ordered = parts
    .map(({ key, part }) => ({ key, part, contribution: weights[key] * part.score }))
    .filter((x) => x.contribution > 0 && x.part.reasons.length)
    .sort((a, b) => b.contribution - a.contribution);
  const reasons: MatchReason[] = [];
  for (const round of [0, 1, 2]) {
    for (const { key, part } of ordered) {
      const c = part.reasons[round];
      if (c && reasons.length < 3) reasons.push({ component: key, text: c.text, evidence: c.evidence });
    }
  }

  const total = components.reduce((s, c) => s + c.contribution, 0);
  const coverage = components.filter((c) => c.status === "scored").reduce((s, c) => s + c.weight, 0);
  return {
    startup_id: startup.id,
    founder_id: founder?.id ?? null,
    score: Math.round(total),
    confidence: confidenceFor(coverage),
    coverage: Math.round(coverage * 1000) / 1000,
    components,
    reasons,
    missing: [...new Set(parts.flatMap(({ part }) => part.missing))],
    weights,
    algorithm_version: ALGORITHM_VERSION,
  };
}

/** True when the user's profile has nothing the engine can compare (every component lacks user data). */
export function profileIsEmpty(result: MatchResult): boolean {
  return result.components.every((c) => c.status === "no_user_data");
}
