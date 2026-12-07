import { scoreMatch, type MatchResult } from "@/lib/matching";
import { buildEmailContext, generateTemplateEmail, type EmailFact } from "@/lib/email";
import type { CatalogEvidence, Founder } from "@/lib/types";
import { catalogFounders } from "./catalog";
import { SAMPLE_PERSONAS } from "./personas";

/**
 * The landing page's worked example, computed by the real product code: the
 * matching engine ranks the researched catalog for each sample profile, and the
 * deterministic (no-AI) generator writes the email. Nothing is hand-written.
 * Everything returned is plain data so it can cross to client components.
 */

export type ShowcaseFounder = {
  id: string;
  name: string;
  designation: string;
  company: string;
  domain: string;
  industry: string;
  city: string | null;
  score: number;
  confidence: MatchResult["confidence"];
  reasons: string[];
};

export type ShowcaseSentence = {
  text: string;
  /** Paragraph index in the email body (0 = greeting). */
  paragraph: number;
  /** Ids of the facts this sentence restates. Empty = fixed wording (greeting, ask, sign-off). */
  factIds: string[];
};

export type ShowcaseCase = {
  persona: {
    key: string;
    label: string;
    role: string;
    fullName: string;
    headline: string;
    skills: string[];
    experience: string | null;
    project: string | null;
    preferences: string[];
  };
  top: ShowcaseFounder[];
  match: MatchResult;
  founder: ShowcaseFounder & {
    evidence: CatalogEvidence[];
    sourceUrl: string | null;
    /** Contact research, shaped for the app's EmailProvenance component. */
    contact: Pick<Founder, "public_email" | "email_status" | "email_source_url" | "contact_sources_checked" | "contact_checked_at">;
  };
  email: { subject: string; sentences: ShowcaseSentence[]; wordCount: number };
  /** Facts the email draws on, in the order the generator numbered them. */
  facts: EmailFact[];
};

const STOP = new Set(
  (
    "about above after again also among and another any are because been before being between both but can could did does doing down during each from further have having here into its itself just more most much myself once only other over own same should some such than that their them then there these they this those through under until very was were what when where which while who whom why will with would you your yours " +
    "i'm i'd i've let's work works team thinks learn like exploring understand used relevant one areas want stood out overlaps fit skills role roles noticed"
  ).split(" "),
);
const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’']/g, "'")
    .split(/[^a-z0-9+.#'&-]+/)
    .map((w) => w.replace(/^[.'-]+|[.'-]+$/g, ""))
    .filter((w) => (w.length >= 3 || /^(ai|ml|ui|ux|go)$/.test(w)) && !STOP.has(w));

/**
 * Which facts a sentence restates. The generator copies phrases from the fact
 * sheet, so a factual sentence shares distinctive words with its facts. Names
 * are not counted as overlap (they appear everywhere); a fact counts when it
 * shares at least two other distinctive words with the sentence. The strongest
 * three are kept. A sentence that names the sender or the founder also points
 * at that identity fact. Sentences with no match are the generator's fixed
 * wording (the ask and the call to action).
 */
export function attributeSentence(
  sentence: string,
  facts: EmailFact[],
  names: { user: string; founder: string; founderFirst: string; company: string },
): string[] {
  const lower = sentence.toLowerCase();
  const nameWords = new Set([names.user, names.founder, names.company].flatMap(words));
  const sw = new Set(words(sentence).filter((w) => !nameWords.has(w)));
  const scored = facts
    .map((f) => ({ id: f.id, n: words(f.text).filter((w, i, all) => sw.has(w) && all.indexOf(w) === i).length }))
    .filter((x) => x.n >= 2)
    .sort((a, b) => b.n - a.n)
    .slice(0, 3)
    .map((x) => x.id);
  const identity = (name: string) => facts.find((f) => f.text === name || f.text.startsWith(`${name},`))?.id;
  const ids = new Set(scored);
  if (names.user && lower.includes(names.user.toLowerCase())) {
    const u = identity(names.user);
    if (u) ids.add(u);
  }
  if (ids.size === 0 && names.founderFirst && new RegExp(`\\b${names.founderFirst}\\b`, "i").test(sentence)) {
    const f = identity(names.founder);
    if (f) ids.add(f);
  }
  if (ids.size === 0 && names.company && lower.includes(names.company.toLowerCase())) {
    const c = facts.find((f) => f.kind === "company")?.id;
    if (c) ids.add(c);
  }
  return [...ids];
}

/** Splits an email body into sentences, keeping paragraph numbers. Sign-off lines stay whole. */
export function splitSentences(body: string): { text: string; paragraph: number }[] {
  return body.split(/\n\n+/).flatMap((para, paragraph) => {
    const p = para.trim();
    if (!p) return [];
    if (p.includes("\n")) return [{ text: p, paragraph }];
    // A sentence ends at . ! or ? followed by a space and a capital ("B.Tech" and "next.js" do not split).
    return p
      .split(/(?<=[.!?])\s+(?=[A-Z])/)
      .map((t) => ({ text: t.trim(), paragraph }))
      .filter((x) => x.text);
  });
}

function toFounder(f: ReturnType<typeof catalogFounders>[number], m: MatchResult): ShowcaseFounder {
  return {
    id: f.id,
    name: f.full_name,
    designation: f.designation,
    company: f.startup.name,
    domain: f.startup.domain ?? "",
    industry: f.startup.industry,
    city: f.startup.hq_city,
    score: m.score,
    confidence: m.confidence,
    reasons: m.reasons.map((r) => r.text),
  };
}

function buildCase(personaIndex: number): ShowcaseCase {
  const p = SAMPLE_PERSONAS[personaIndex]!;
  const founders = catalogFounders();
  const ranked = founders
    .map((f) => ({ f, m: scoreMatch(p.profile, f.startup, f) }))
    .sort((a, b) => b.m.score - a.m.score || a.f.full_name.localeCompare(b.f.full_name));
  // One founder per company in the shortlist, so three cards show three companies.
  const seen = new Set<string>();
  const top = ranked.filter(({ f }) => (seen.has(f.startup_id) ? false : (seen.add(f.startup_id), true))).slice(0, 3);
  const best = top[0]!;

  const ctx = buildEmailContext(p.profile, best.f, best.m);
  const email = generateTemplateEmail(ctx, 0);
  const names = { user: ctx.user.fullName, founder: ctx.founder.fullName, founderFirst: ctx.founder.firstName, company: ctx.company.name };
  const sentences = splitSentences(email.body).map((s) => ({ ...s, factIds: attributeSentence(s.text, ctx.facts, names) }));
  const usedIds = new Set(sentences.flatMap((s) => s.factIds));

  const exp = p.profile.experience[0];
  const proj = p.profile.projects[0];
  return {
    persona: {
      key: p.key,
      label: p.label,
      role: p.role,
      fullName: ctx.user.fullName,
      headline: ctx.user.headline,
      skills: ctx.user.skills,
      experience: exp ? `${exp.role}, ${exp.company}` : null,
      project: proj ? proj.name : null,
      preferences: [...p.profile.preferred_industries, ...p.profile.preferred_locations].slice(0, 4),
    },
    top: top.map(({ f, m }) => toFounder(f, m)),
    match: best.m,
    founder: {
      ...toFounder(best.f, best.m),
      evidence: best.f.evidence,
      sourceUrl: best.f.source_urls[0] ?? null,
      contact: {
        public_email: best.f.public_email,
        email_status: best.f.email_status,
        email_source_url: best.f.email_source_url,
        contact_sources_checked: best.f.contact_sources_checked,
        contact_checked_at: best.f.contact_checked_at,
      },
    },
    email: { subject: email.subject, sentences, wordCount: email.body.split(/\s+/).filter(Boolean).length },
    facts: ctx.facts.filter((f) => usedIds.has(f.id)),
  };
}

let cached: ShowcaseCase[] | null = null;
export function showcaseCases(): ShowcaseCase[] {
  cached ??= SAMPLE_PERSONAS.map((_, i) => buildCase(i));
  return cached;
}
