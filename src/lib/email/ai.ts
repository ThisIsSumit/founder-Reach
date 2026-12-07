import { z } from "zod";
import type { AIProvider } from "@/lib/ai/types";
import { checkGrounding, removeOffendingSentences } from "./guard";
import { TARGET_WORDS } from "./template";
import type { EmailContext, GeneratedEmail, GuardIssue } from "./types";

const outputSchema = z.object({
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(4000),
  facts_used: z.array(z.string().max(8)).max(40).default([]),
});

const outputJsonSchema = {
  type: "object",
  properties: {
    subject: { type: "string" },
    body: { type: "string" },
    facts_used: { type: "array", items: { type: "string" } },
  },
  required: ["subject", "body", "facts_used"],
};

/** Different angles so "Regenerate" gives a different draft, not a paraphrase. */
export const AI_ANGLES = [
  "Lead with the strongest common ground (an M fact), then one relevant experience or project of the sender.",
  "Lead with the sender's most relevant project or experience, then connect it to what the company does.",
  "Lead with one specific, concrete question about the company's work that the sender's background makes them curious about.",
] as const;

const SYSTEM = [
  "You write short, specific cold emails from a student or professional to a startup founder in India.",
  "HARD RULES:",
  "1. Use ONLY the numbered facts provided. Never add names, companies, tools, numbers, dates, achievements, funding, hiring news, or interests that are not in the facts.",
  "2. Never claim a prior relationship, meeting, conversation or mutual connection.",
  "3. Never say the company is hiring. The sender may ask whether there is a fit.",
  "4. No flattery or filler (no 'huge fan', 'amazing', 'visionary', 'I hope this email finds you well').",
  "5. Never write 'like you', 'we both' or 'we share' unless an M fact explicitly says the sender shares a background (same institution or employer) or a listed interest with the founder. A company's focus is not the founder's personal interest.",
  "6. Never describe things the sender did or felt that are not in the facts (no 'I have followed your work', 'I have long admired').",
  "7. Describe the sender only as their headline, roles and education say. Never infer their current status from dates (no 'final-year student', 'recent graduate' unless a fact says so).",
  "8. Do not use digits unless that exact number appears in a fact. No links, email addresses, placeholders, brackets or markdown.",
  `9. Body: ${TARGET_WORDS.min}-${TARGET_WORDS.max} words, plain text, short paragraphs separated by blank lines.`,
  "STRUCTURE: greeting with the founder's first name; who the sender is (one sentence); one genuine commonality from the facts; one specific reason for writing to this founder; a clear, polite ask (a short call or a pointer to the right person); sign-off with the sender's full name.",
  "If the facts are thin, write a shorter, conservative email rather than inventing anything.",
  'Return JSON: {"subject": string (specific, under 90 characters), "body": string, "facts_used": [ids of every fact you relied on]}.',
].join("\n");

function prompt(ctx: EmailContext, angle: string, feedback: GuardIssue[]): string {
  const facts = ctx.facts.map((f) => `${f.id} [${f.label}] ${f.text}`).join("\n");
  const lines = [
    `Sender: ${ctx.user.fullName || "(name not given)"}`,
    `Founder: ${ctx.founder.fullName} (address them as "${ctx.founder.firstName}")`,
    `Company: ${ctx.company.name}`,
    `Angle: ${angle}`,
    "",
    "FACTS:",
    facts,
  ];
  if (feedback.length) {
    lines.push("", "Your previous draft was rejected for these reasons. Fix every one:", ...feedback.map((i) => `- ${i.message}`));
  }
  return lines.join("\n");
}

export type AiEmailResult =
  | { ok: true; email: GeneratedEmail; attempts: number }
  | { ok: false; error: string; issues: GuardIssue[]; attempts: number };

/**
 * Generates an email with the given provider, then checks it against the fact
 * sheet. One retry with the guard's feedback; if it still fails, the caller
 * falls back to the deterministic template.
 */
export async function generateAiEmail(provider: AIProvider, ctx: EmailContext, variant = 0): Promise<AiEmailResult> {
  const v = ((variant % AI_ANGLES.length) + AI_ANGLES.length) % AI_ANGLES.length;
  let feedback: GuardIssue[] = [];
  let lastError = "";
  for (let attempt = 1; attempt <= 2; attempt++) {
    const res = await provider.generateJson({
      system: SYSTEM,
      prompt: prompt(ctx, AI_ANGLES[v], feedback),
      schema: outputSchema,
      jsonSchema: outputJsonSchema,
      temperature: variant === 0 && attempt === 1 ? 0.3 : 0.7,
      timeoutMs: 30000,
    });
    if (!res.ok) return { ok: false, error: res.error, issues: [], attempts: attempt };

    const body = res.data.body.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    const subject = res.data.subject.replace(/\s+/g, " ").trim();
    const issues = checkGrounding({ subject, body }, ctx);

    const ids = new Set(res.data.facts_used);
    const facts = ctx.facts.filter((f) => ids.has(f.id));
    if (!facts.some((f) => f.kind === "user") || !facts.some((f) => f.kind !== "user")) {
      issues.push({ code: "facts_used", message: "facts_used must cite at least one sender fact and one founder, company or common-ground fact." });
    }
    const accept = (finalBody: string, removed: string[]): AiEmailResult => {
      const withLinks = ctx.user.links.length ? `${finalBody}\n${ctx.user.links.join("\n")}` : finalBody;
      return { ok: true, email: { subject, body: withLinks, generator: res.model, facts, variant: v, removed }, attempts: attempt };
    };
    if (!issues.length) return accept(body, []);

    // If every problem is a specific phrase, drop those sentences and re-check: removing text can't add a claim.
    const repaired = removeOffendingSentences(body, issues);
    if (repaired && !checkGrounding({ subject, body: repaired.body }, ctx).length) return accept(repaired.body, repaired.removed);

    feedback = issues;
    lastError = issues.map((i) => i.message).join(" ");
  }
  return { ok: false, error: `The AI draft didn't pass the fact check: ${lastError}`, issues: feedback, attempts: 2 };
}
