import { countWords } from "@/lib/text";
import { contextCorpus } from "./context";
import type { EmailContext, GuardIssue } from "./types";

/** Hard limits for a generated draft (the 80–140 target is shown to the user as guidance). */
export const GUARD_WORDS = { min: 60, max: 180 } as const;

/** Capitalised words that are fine anywhere: sentence furniture, not claims. */
const ALLOWED_CAPS = new Set(
  [
    "i", "i'm", "i've", "i'd", "i'll", "hi", "hello", "dear", "best", "regards", "thanks", "thank", "cheers", "warm", "sincerely",
    "india", "indian", "linkedin", "github", "email", "ps",
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
    "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december",
  ],
);

/**
 * Ordinary words that often start a sentence in an email. A capitalised sentence
 * opener outside this list (and not an -ing/-ed/-ly word) must appear in the facts,
 * so "Flipkart taught me…" is caught even at the start of a sentence.
 */
const COMMON_OPENERS = new Set(
  (
    "a an the this that these those it its my your our their his her we you he she they there here what which who whom whose how why where when " +
    "if as at in on of for from with without by to into onto about after before during while since because although though unless until once " +
    "and but or so yet nor both either neither not no yes also just only even still again then now soon today lately later earlier previously " +
    "currently recently most more many much some any each every all one two first second next last finally lastly overall instead otherwise " +
    "however moreover additionally meanwhile therefore thus hence likewise similarly perhaps maybe ideally hopefully happy glad thanks thank " +
    "please let would could can will shall may might must should do does did is are was were am be been have has had over through across " +
    "within among between under above around beyond besides alongside outside inside near past per via whether than like given being having " +
    "quick short brief great good kind warm best regards cheers sincerely dear hi hello hey sorry sure keen eager curious excited interested " +
    "grateful appreciate looking hoping writing reaching following working building separately specifically particularly personally " +
    "professionally beyond apart outside back right well really very quite rather certainly indeed anyway essentially generally usually often " +
    "sometimes always never ever already such same other another own few several less fewer least much part day week month year time team " +
    "work role roles project projects experience background skills question questions idea ideas note feedback advice help chat call " +
    "conversation opportunity opportunities internship internships job career learning engineering design research product products " +
    "company startup startups platform"
  ).split(" "),
);

/** Claims about a relationship that cannot be true in a cold email. */
const RELATIONSHIP = /\b(we met|we spoke|as (we )?discussed|you may remember|our (last |recent )?(call|conversation|chat|meeting)|mutual (friend|connection)|reconnect(ing)?|following up on our|great to meet|nice meeting)\b/i;
/** Hiring claims ("I saw you're hiring"); a question ("if you're hiring") is fine. */
const HIRING_CLAIM = /(?<!\b(if|whether) )\b(you('re| are)|your team is|[A-Z][\w.]* is) (currently |actively )?hiring\b|\b(your|the) (open|job) (role|position|opening|posting)s?\b|\bjob (posting|opening|listing|ad)s?\b|\bsaw (that )?(you|your team) (are|is) hiring\b/i;
/** Funding talk: we never give the generator funding facts, so any mention is invented. */
const FUNDING = /\b(raised|fund(ing|raise|raising)|series [a-f]\b|valuation|unicorn|ipo\b|investors?|seed round|crore|million|billion)\b/i;
const FLATTERY = /\b(huge fan|big fan|amazing|incredible|visionary|legendary|game[- ]?chang\w*|revolutioni[sz]\w*|truly inspiring|deeply inspired|i('ve| have) (long |always )?admired|hope this (email|message|note) finds you)\b/i;
/** Invented history of the sender paying attention ("I've followed your work closely"). */
const ATTENTION_CLAIM = /\bi('ve| have)( long| always)? (been )?(follow(ed|ing)|track(ed|ing)|watch(ed|ing)|admir(ed|ing))\b|\bfollowed (your|the) .{0,40}closely\b|\b(long-?time|keen|big) (follower|user|admirer)\b/i;
/** The sender's current status inferred from dates ("final year" from "2022–2026"); only allowed if the facts say it. */
const STATUS_CLAIM = /\b(final|pre-final|first|second|third|fourth)[- ]year\b|\bgraduating\b|\brecent(ly)? graduat\w*|\bfresh (graduate|grad)\b|\bfresher\b|\bcurrently (studying|pursuing|enrolled)\b/i;
/** Claims of something shared with the founder; only allowed when a fact says so. */
const SHARED_CLAIM = /\b(just like you|like you|as you (did|do)|we both|both of us|we share|we have in common|same (school|college|university|alma mater|employer))\b/i;
const PLACEHOLDER =/\[[^\]]*\]|\{\{|\}\}|<[a-z][^>]*>|\b(TODO|TBD|lorem ipsum|your name|company name|founder name)\b/i;
const LINK_OR_EMAIL = /https?:\/\/|www\.|[\w.+-]+@[\w-]+\.[\w.]+/i;
const MARKDOWN = /(^|\n)\s*(#{1,6}\s|[*-]\s|\d+\.\s)|\*\*|__/;

const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "'");

/**
 * Checks a generated email against its fact sheet. Returns blocking issues; an
 * empty list means the draft may be shown. Heuristic by design: it rejects a
 * draft that names a person, company, number or claim the facts don't contain.
 */
export function checkGrounding(email: { subject: string; body: string }, ctx: EmailContext): GuardIssue[] {
  const issues: GuardIssue[] = [];
  const corpus = norm(contextCorpus(ctx));
  const all = `${email.subject}\n${email.body}`;
  const words = countWords(email.body);

  if (email.subject.trim().length < 5 || email.subject.length > 120) issues.push({ code: "subject_length", message: "Subject must be 5–120 characters." });
  if (words < GUARD_WORDS.min || words > GUARD_WORDS.max) issues.push({ code: "length", message: `Body is ${words} words (allowed ${GUARD_WORDS.min}–${GUARD_WORDS.max}).` });
  if (!norm(email.body).includes(norm(ctx.founder.firstName))) issues.push({ code: "greeting", message: `Body never addresses ${ctx.founder.firstName}.` });
  const ph = PLACEHOLDER.exec(all);
  if (ph) issues.push({ code: "placeholder", message: `Contains a placeholder or template marker (“${ph[0].slice(0, 40)}”).` });
  if (LINK_OR_EMAIL.test(email.body.replace(new RegExp(ctx.user.links.map(escape).join("|") || "$^", "g"), ""))) {
    issues.push({ code: "link", message: "Contains a link or email address that is not one of your profile links." });
  }
  if (MARKDOWN.test(email.body)) issues.push({ code: "markdown", message: "Uses markdown formatting; emails must be plain text." });

  const rel = RELATIONSHIP.exec(all);
  if (rel) issues.push({ code: "relationship", message: `Claims a prior relationship (“${rel[0]}”).`, match: rel[0] });
  const hire = HIRING_CLAIM.exec(all);
  if (hire) issues.push({ code: "hiring", message: `States hiring information that isn't in the facts (“${hire[0]}”).`, match: hire[0] });
  const fund = FUNDING.exec(all);
  if (fund && !corpus.includes(norm(fund[0]))) issues.push({ code: "funding", message: `Mentions funding (“${fund[0]}”), which is never in the facts.`, match: fund[0] });
  const flat = FLATTERY.exec(all);
  if (flat) issues.push({ code: "flattery", message: `Uses flattery or filler (“${flat[0]}”).`, match: flat[0] });
  const attention = ATTENTION_CLAIM.exec(all);
  if (attention) issues.push({ code: "attention", message: `Claims something the sender did that isn't in the facts (“${attention[0]}”).`, match: attention[0] });
  const status = STATUS_CLAIM.exec(all);
  const dehyphen = (s: string) => norm(s).replace(/-/g, " ");
  if (status && !dehyphen(corpus).includes(dehyphen(status[0]))) {
    issues.push({ code: "status", message: `States the sender's current status (“${status[0]}”), which the profile doesn't say.`, match: status[0] });
  }
  const shared = SHARED_CLAIM.exec(all);
  if (shared && !hasSharedFact(ctx)) {
    issues.push({ code: "shared", message: `Claims something in common with the founder (“${shared[0]}”), but no fact shows a shared background or interest.`, match: shared[0] });
  }

  // Every number must appear in the facts (years, counts, percentages, money).
  for (const n of all.match(/\d[\d,.]*%?/g) ?? []) {
    const bare = n.replace(/[.,]+$/, "");
    if (!corpus.includes(norm(bare))) issues.push({ code: "number", message: `Uses the number “${bare}”, which is not in the facts.`, match: bare });
  }

  // Every capitalised word that isn't starting a sentence/line must come from the facts (names, companies, places, tools).
  const known = corpusTokens(corpus);
  const isKnown = (p: string) => {
    const w = norm(p);
    return ALLOWED_CAPS.has(w) || known.has(w) || known.has(w.replace(/e?s$/, "")) || known.has(`${w}s`);
  };
  const unknown = new Set<string>();
  for (const line of all.split("\n")) {
    // Tokens may start with a digit so "3D" stays one token (digits are checked by the number rule).
    const re = /[A-Za-z0-9][\w'’.+#&-]*/g;
    let m: RegExpExecArray | null;
    let first = true;
    while ((m = re.exec(line))) {
      const raw = m[0];
      const before = line.slice(0, m.index).trimEnd();
      const sentenceStart = first || /[.!?:]$/.test(before);
      first = false;
      if (!/^[A-Z]/.test(raw)) continue;
      const word = raw.replace(/['’]s$/, "").replace(/[.]+$/, "");
      // A sentence-initial capital is usually just grammar: only treat it as a name if it isn't a common opener.
      if (sentenceStart && (COMMON_OPENERS.has(norm(word)) || /^[a-z]+(ing|ed|ly)$/.test(norm(word)))) continue;
      if (isKnown(word)) continue;
      if (word.split(/[-/]/).filter(Boolean).every(isKnown)) continue;
      unknown.add(word);
    }
  }
  for (const w of unknown) issues.push({ code: "unknown_name", message: `Mentions “${w}”, which is not in your profile or the founder's sources.`, match: w });

  return issues;
}

/**
 * Removes every body sentence containing an offending phrase. Deleting text can't
 * add a claim, so this is safe; the caller must re-check the result (length, greeting).
 * Returns null when an issue has no phrase (e.g. length) or the phrase is in the subject only.
 */
export function removeOffendingSentences(body: string, issues: GuardIssue[]): { body: string; removed: string[] } | null {
  if (!issues.length || issues.some((i) => !i.match)) return null;
  // Whole-word matching: a flagged "F" (from "Series F") must not remove every sentence containing an f.
  const phrases = issues.map((i) => new RegExp(`(^|[^\\w])${escape(norm(i.match!))}($|[^\\w])`, "i"));
  const removed: string[] = [];
  const paragraphs = body.split(/\n{2,}/).map((para) => {
    // Greeting and sign-off paragraphs are never edited.
    if (/^(hi|hello|dear)\b/i.test(para.trim()) && para.trim().split(/\s+/).length <= 4) return para;
    const sentences = para.split(/(?<=[.!?])\s+/);
    const kept = sentences.filter((s) => {
      const hit = phrases.some((p) => p.test(norm(s)));
      if (hit) removed.push(s.trim());
      return !hit;
    });
    return kept.join(" ");
  });
  if (!removed.length) return null;
  return { body: paragraphs.filter((p) => p.trim()).join("\n\n"), removed };
}

/** True when matching found real common ground with the founder personally (education, employer or a listed interest). */
function hasSharedFact(ctx: EmailContext): boolean {
  return ctx.reasons.some(
    (r) =>
      r.component === "interests" &&
      (r.evidence.you.startsWith("education: ") || r.evidence.you.startsWith("experience: ") || r.evidence.them.includes("listed interest")),
  );
}

/** Whole tokens of the fact sheet (so "Al" does not match inside "Sarvam AI's"). */
function corpusTokens(corpus: string): Set<string> {
  const out = new Set<string>();
  for (const t of corpus.split(/[^a-z0-9'.+#&-]+/)) {
    const base = t.replace(/^[.'-]+|[.'-]+$/g, "").replace(/'s$/, "");
    if (!base) continue;
    out.add(base);
    for (const part of base.split(/[-/]/)) if (part) out.add(part);
  }
  return out;
}

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
