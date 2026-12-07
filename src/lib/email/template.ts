import { countWords } from "@/lib/text";
import type { MatchReason } from "@/lib/matching";
import type { EmailContext, EmailFact, GeneratedEmail } from "./types";

export const TEMPLATE_VERSION = "1";
export const TEMPLATE_VARIANTS = 3;
export const TARGET_WORDS = { min: 80, max: 140 } as const;

// ---------------------------------------------------------------- text helpers
const stripEnd = (s: string) => s.trim().replace(/[.!?;:,\s]+$/, "");
const firstSentence = (s: string) => /^(.+?[.!?])(\s|$)/.exec(s.trim())?.[1] ?? s.trim();
/** Lower-cases the first letter unless the first word looks like a name or acronym ("WhatsApp", "ML"). */
export function lowerFirst(s: string): string {
  const word = s.split(/[\s-]/)[0] ?? "";
  if (/^I(['’]|$)/.test(word)) return s; // the pronoun: "I'd", "I"
  if (word.length > 1 && /[A-Z]/.test(word.slice(1))) return s;
  return s.charAt(0).toLowerCase() + s.slice(1);
}
const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const article = (s: string) => {
  const w = s.split(/\s/)[0] ?? "";
  if (/^[A-Z]{2,}$/.test(w)) return /^[AEFHILMNORSX]/.test(w) ? "an" : "a";
  return /^[aeiou]/i.test(w) ? "an" : "a";
};
const list = (xs: string[], joiner = "and") =>
  xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} ${joiner} ${xs[xs.length - 1]}`;
/** "label: value" (the matching engine's evidence format) → "value". */
const valueOf = (you: string) => you.slice(you.indexOf(": ") + 2).trim();
const shorten = (s: string, maxWords: number) => {
  const sentence = firstSentence(s);
  const words = sentence.split(/\s+/);
  return words.length <= maxWords ? stripEnd(sentence) : stripEnd(words.slice(0, maxWords).join(" "));
};
const PAST_TENSE = /^(built|led|wrote|made|ran|drove|grew|set|took|won|began|taught|shipped|designed|developed|created|implemented|worked|automated|migrated|launched|improved|reduced|owned|managed|maintained|deployed|added|wrote|trained|researched|analysed|analyzed|integrated|contributed|optimised|optimized|scaled|helped|co-built)\b/i;
const THIRD_PERSON_VERB = /^[A-Z][a-z]+s\b/;

export function industryPhrase(industry: string): string {
  return industry
    .replace(/&/g, "and")
    .split(" ")
    .map((w) => (/[A-Z].*[A-Z]|\d/.test(w) ? w : w.toLowerCase()))
    .join(" ");
}

/** The tech-area label inside a skills/work reason, e.g. "AI and machine learning". */
function areaOf(reason: MatchReason | undefined): string | null {
  if (!reason) return null;
  return /work in (.+)\.$/.exec(reason.text)?.[1] ?? /relevant to .+?'s (.+)\.$/.exec(reason.text)?.[1] ?? null;
}

// ---------------------------------------------------------------- sentences
type Proof = { kind: "experience" | "project"; name: string; sentence: string; factHint: string };

function proofs(ctx: EmailContext): Proof[] {
  const out: Proof[] = [];
  // Prefer the user's own capitalisation from their skills list ("pytorch" tag → "PyTorch").
  const skillCase = new Map(ctx.user.skills.map((s) => [s.toLowerCase(), s]));
  const tech = (t: string) => skillCase.get(t.toLowerCase()) ?? t;
  for (const e of ctx.user.experience) {
    let s = `I worked as ${article(e.role)} ${e.role} at ${e.company}`;
    if (e.summary) {
      const sum = shorten(e.summary, 28);
      s += PAST_TENSE.test(sum) ? `, where I ${lowerFirst(sum)}` : ` (${lowerFirst(sum)})`;
    }
    out.push({ kind: "experience", name: `${e.role} at ${e.company}`, sentence: `${s}.`, factHint: `${e.role} at ${e.company}` });
  }
  for (const p of ctx.user.projects) {
    let s = `I built ${p.name}`;
    if (p.tech.length) s += ` with ${list(p.tech.slice(0, 3).map(tech))}`;
    if (p.description) s += `: ${lowerFirst(shorten(p.description, 26))}`;
    out.push({ kind: "project", name: p.name, sentence: `${s}.`, factHint: p.name });
  }
  return out;
}

/** Puts the experience/project the matching engine cited first. */
function rankProofs(all: Proof[], reasons: MatchReason[]): Proof[] {
  const cited = (p: Proof) => reasons.some((r) => r.evidence.you.includes(p.name) || r.text.includes(p.name));
  return [...all].sort((a, b) => Number(cited(b)) - Number(cited(a)));
}

function companySentence(ctx: EmailContext): string {
  const summary = stripEnd(ctx.company.summary);
  if (!summary) return "";
  if (/^(a|an|the)\s/i.test(summary)) return `As I understand it, ${ctx.company.name} is ${lowerFirst(summary)}.`;
  if (THIRD_PERSON_VERB.test(summary)) return `As I understand it, ${ctx.company.name} ${lowerFirst(summary)}.`;
  return `As I understand it, ${ctx.company.name} works on ${lowerFirst(summary)}.`;
}

/** One sentence of common ground, built only from the reason's evidence. Null if the reason can't be phrased safely. */
function commonGround(ctx: EmailContext, r: MatchReason): string | null {
  const { you, them } = r.evidence;
  const company = ctx.company.name;
  switch (r.component) {
    case "interests": {
      if (you.startsWith("education: ")) return `I noticed we both studied at ${valueOf(you)}.`;
      if (you.startsWith("experience: ")) {
        const exp = ctx.user.experience.find((e) => `${e.role} at ${e.company}` === valueOf(you));
        return exp ? `I noticed we have both worked at ${exp.company}.` : null;
      }
      if (them.includes("listed interest")) return `Your public profile lists ${valueOf(you)} as an interest, and it is one of mine too.`;
      return `I'm interested in ${valueOf(you)}, which is close to what ${company} works on.`;
    }
    case "skills": {
      const area = areaOf(r);
      if (area) return `I work with ${valueOf(you)}, which overlaps with ${company}'s work in ${area}.`;
      return `${company}'s public materials mention ${valueOf(you)}, which I work with.`;
    }
    case "industry": {
      if (you.startsWith("preferred industries: ") && them.startsWith("industry")) {
        return `${upperFirst(industryPhrase(ctx.company.industry))} is one of the areas I most want to work in, which is why ${company} stood out to me.`;
      }
      return null; // adjacent-industry and work-touched reasons are covered by the proof sentence.
    }
    default:
      return null;
  }
}

function askSentence(ctx: EmailContext, topic: string): string {
  const roles = ctx.user.targetRoles.slice(0, 2);
  const learn = `I'd like to learn how your team thinks about ${topic}`;
  return roles.length ? `I'm exploring ${list(roles, "or")} roles, and ${lowerFirst(learn)}.` : `${learn}.`;
}

const CTAS = [
  "Would you be open to a short call in the next couple of weeks? If you're not the right person, a pointer to someone on your team would be much appreciated.",
  "Would you have time for a brief chat sometime soon? I'm happy to work around your schedule.",
  "If it helps, I can share more about my work first. Would you be open to a quick conversation?",
];
const SIGNOFFS = ["Best,", "Thanks,", "Thank you,"];

/** Facts whose text contains any of the given phrases (for the "facts used" record). */
function factsMentioning(ctx: EmailContext, phrases: string[]): EmailFact[] {
  const ps = phrases.map((p) => p.toLowerCase()).filter((p) => p.length > 2);
  return ctx.facts.filter((f) => ps.some((p) => f.text.toLowerCase().includes(p)));
}

/**
 * Deterministic, grounded email: every clause is either fixed connective text or
 * copied from the fact sheet. `variant` changes the opening, emphasis, ask and
 * subject so "Regenerate" gives a genuinely different draft without AI.
 */
export function generateTemplateEmail(ctx: EmailContext, variant = 0): GeneratedEmail {
  const v = ((variant % TEMPLATE_VARIANTS) + TEMPLATE_VARIANTS) % TEMPLATE_VARIANTS;
  const company = ctx.company.name;
  const used: string[] = [company, ctx.founder.fullName];

  // Common ground: rotate the primary reason by variant among the ones we can phrase.
  const phrased = ctx.reasons
    .map((r) => ({ r, s: commonGround(ctx, r) }))
    .filter((x): x is { r: MatchReason; s: string } => Boolean(x.s));
  const primary = phrased.length ? phrased[v % phrased.length] : undefined;
  const skillReason = ctx.reasons.find((r) => r.component === "skills");
  const topic = areaOf(skillReason) ?? industryPhrase(ctx.company.industry);

  const ranked = rankProofs(proofs(ctx), ctx.reasons);
  const proof = ranked[v === 2 && ranked.length > 1 ? 1 : 0];
  const extraProof = ranked.find((p) => p !== proof && p.kind !== proof?.kind);

  // Intro
  let intro = "";
  if (ctx.user.fullName) {
    const headline = ctx.user.headline.replace(/\s*[·|•]\s*/g, ", ");
    const edu = ctx.user.education[0];
    if (headline) intro = `I'm ${ctx.user.fullName}, ${/^(a|an|the)\s/i.test(headline) ? "" : `${article(lowerFirst(headline))} `}${lowerFirst(headline)}.`;
    else if (edu) {
      const what = [edu.degree, edu.institution].filter(Boolean).join(", ");
      // Avoid "Name (x) (B.Tech, …)" when the name itself ends in parentheses.
      intro = ctx.user.fullName.endsWith(")") ? `I'm ${ctx.user.fullName}, ${what}.` : `I'm ${ctx.user.fullName} (${what}).`;
    }
    else intro = `I'm ${ctx.user.fullName}.`;
    used.push(ctx.user.fullName);
    if (headline) used.push(ctx.user.headline);
    else if (edu) used.push(edu.institution);
  }

  const common = primary?.s ?? `I came across ${company} while looking at ${industryPhrase(ctx.company.industry)} startups in India.`;
  if (primary) used.push(valueOf(primary.r.evidence.you));
  const companyLine = companySentence(ctx);
  if (proof) used.push(proof.factHint);

  // Order varies by variant: lead with common ground (0, 1) or with the proof (2).
  const middle = v === 2 && proof ? [proof.sentence, companyLine, common] : [companyLine, common, proof?.sentence ?? ""];
  const ask = askSentence(ctx, topic);
  if (ctx.user.targetRoles.length) used.push(...ctx.user.targetRoles.slice(0, 2));

  const assemble = (parts: string[]) => {
    const paragraphs = [
      `Hi ${ctx.founder.firstName},`,
      [intro, ...parts.slice(0, 2)].filter(Boolean).join(" "),
      [...parts.slice(2), ask].filter(Boolean).join(" "),
      CTAS[v],
      [SIGNOFFS[v], ctx.user.fullName].filter(Boolean).join("\n"),
    ];
    return paragraphs.filter(Boolean).join("\n\n");
  };

  let parts = middle.filter(Boolean);
  let body = assemble(parts);
  // Too short: add a second proof point, then the user's core skills.
  if (countWords(body) < TARGET_WORDS.min && extraProof) {
    parts = [...parts, extraProof.sentence];
    used.push(extraProof.factHint);
    body = assemble(parts);
  }
  if (countWords(body) < TARGET_WORDS.min && ctx.user.skills.length >= 2) {
    const top = ctx.user.skills.slice(0, 4);
    parts = [...parts, `Day to day I work with ${list(top)}.`];
    used.push(...top);
    body = assemble(parts);
  }
  // Too long: drop the company recap first, then the extra proof.
  if (countWords(body) > TARGET_WORDS.max && companyLine) {
    parts = parts.filter((p) => p !== companyLine);
    body = assemble(parts);
  }
  if (countWords(body) > TARGET_WORDS.max && extraProof) {
    parts = parts.filter((p) => p !== extraProof.sentence);
    body = assemble(parts);
  }
  if (ctx.user.links.length) body += `\n${ctx.user.links.join("\n")}`;

  const roleWord = ctx.user.targetRoles[0];
  const subjects = [
    proof ? `${proof.kind === "project" ? proof.name : `${proof.name.split(" at ")[0]} experience`}: a question about ${company}` : null,
    `Interested in ${company}'s work in ${topic}`,
    roleWord ? `${roleWord} enquiry for ${company}` : `A question about ${company}'s work in ${topic}`,
  ];
  const subject = (subjects[v] ?? subjects[1]!).slice(0, 120);

  return {
    subject,
    body,
    generator: `template:${TEMPLATE_VERSION}`,
    facts: factsMentioning(ctx, used),
    variant: v,
  };
}
