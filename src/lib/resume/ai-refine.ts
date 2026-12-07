import { z } from "zod";
import type { AIProvider } from "@/lib/ai/types";
import { enforceGrounding } from "./grounding";
import { EMAIL_RE, PHONE_RE } from "./patterns";
import type { ListKey, ParsedResume } from "./types";

/**
 * Optional AI pass. The model may only COPY text from the resume into fields;
 * its output then goes through the same grounding filter as the rules parser,
 * so anything it invents is discarded. AI results are used only to fill
 * sections the deterministic parser left empty — they never overwrite it.
 */
const aiSchema = z.object({
  education: z
    .array(z.object({ institution: z.string(), degree: z.string().default(""), field: z.string().default(""), start: z.string().default(""), end: z.string().default(""), grade: z.string().default("") }))
    .max(10)
    .default([]),
  experience: z
    .array(z.object({ company: z.string(), role: z.string(), start: z.string().default(""), end: z.string().default(""), summary: z.string().default("") }))
    .max(15)
    .default([]),
  projects: z
    .array(z.object({ name: z.string(), description: z.string().default(""), tech: z.array(z.string()).default([]) }))
    .max(15)
    .default([]),
  skills: z.array(z.string()).max(60).default([]),
  achievements: z.array(z.string()).max(20).default([]),
  interests: z.array(z.string()).max(30).default([]),
});

/**
 * Data minimisation before text leaves our server: the AI pass never extracts
 * contact details, so email addresses and phone numbers are removed.
 */
export function redactForAI(text: string): string {
  return text.replace(new RegExp(EMAIL_RE.source, "gi"), "[email removed]").replace(new RegExp(PHONE_RE.source, "g"), "[phone removed]");
}

const SYSTEM = [
  "You extract structured data from a resume.",
  "Copy text EXACTLY as it appears in the resume. Never paraphrase, infer, translate or add information.",
  "If a field is not present in the resume, use an empty string or empty list.",
  "Return only JSON matching the requested shape.",
].join(" ");

export async function refineWithAI(
  provider: AIProvider,
  resumeText: string,
  base: ParsedResume,
): Promise<{ parsed: ParsedResume; usedAI: boolean; note?: string }> {
  const missing = (["education", "experience", "projects", "skills", "achievements", "interests"] as ListKey[]).filter(
    (k) => base[k].length === 0,
  );
  if (missing.length === 0) return { parsed: base, usedAI: false };

  const res = await provider.generateJson({
    system: SYSTEM,
    prompt: `Extract these sections: ${missing.join(", ")}.\n\nRESUME:\n"""\n${redactForAI(resumeText).slice(0, 12000)}\n"""`,
    schema: aiSchema,
    timeoutMs: 60000,
  });
  if (!res.ok) return { parsed: base, usedAI: false, note: `AI refinement skipped: ${res.error}` };

  const ev = (s: string) => ({ evidence: s.slice(0, 1200), method: "ai" as const });
  const candidate: ParsedResume = { ...base, warnings: [...base.warnings] };
  const ai = res.data;
  if (missing.includes("education")) candidate.education = ai.education.filter((e) => e.institution).map((e) => ({ ...e, ...ev(e.institution) }));
  if (missing.includes("experience")) candidate.experience = ai.experience.filter((e) => e.company && e.role).map((e) => ({ ...e, ...ev(`${e.role} — ${e.company}`) }));
  if (missing.includes("projects")) candidate.projects = ai.projects.filter((p) => p.name).map((p) => ({ ...p, url: null, ...ev(p.name) }));
  if (missing.includes("skills")) candidate.skills = ai.skills.map((v) => ({ value: v, ...ev(v) }));
  if (missing.includes("achievements")) candidate.achievements = ai.achievements.map((v) => ({ value: v, ...ev(v) }));
  if (missing.includes("interests")) candidate.interests = ai.interests.map((v) => ({ value: v, ...ev(v) }));

  const grounded = enforceGrounding(candidate, resumeText);
  grounded.parserVersion = `${base.parserVersion}+${res.model}`;
  return { parsed: grounded, usedAI: true };
}
