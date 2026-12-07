"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getAIProvider } from "@/lib/ai";
import { loadEmailContext } from "@/lib/data/email";
import { generateAiEmail, generateTemplateEmail, type EmailFact } from "@/lib/email";
import type { ActionResult } from "@/lib/types";

const inputSchema = z.object({
  founderId: z.uuid(),
  mode: z.enum(["ai", "template"]),
  variant: z.number().int().min(0).max(1000).default(0),
});

export type GeneratedDraft = {
  subject: string;
  body: string;
  generator: string;
  facts: EmailFact[];
  variant: number;
  /** Sentences the fact check deleted from the AI draft (empty for templates). */
  removed: string[];
  /** "ai" when the AI draft passed the fact check; "template" otherwise. */
  source: "ai" | "template";
  /** Why the template was used instead of AI, when AI was requested. */
  fallbackReason: string | null;
};

/**
 * Generates a draft from the server-side fact sheet. Never saves anything: the
 * client shows it as a suggestion, and the user decides whether to use it.
 * AI output that fails the grounding check is discarded in favour of the template.
 */
export async function generateEmail(input: z.input<typeof inputSchema>): Promise<ActionResult<GeneratedDraft>> {
  await requireUser();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  const { founderId, mode, variant } = parsed.data;

  const loaded = await loadEmailContext(founderId);
  if (!loaded) return { ok: false, error: "Founder not found." };
  const { ctx } = loaded;

  const template = (fallbackReason: string | null): ActionResult<GeneratedDraft> => {
    const t = generateTemplateEmail(ctx, variant);
    return {
      ok: true,
      data: { ...t, removed: [], source: "template", fallbackReason },
      message: fallbackReason ? "AI unavailable; used the no-AI template" : "Template draft generated",
    };
  };

  if (mode === "template") return template(null);

  const provider = await getAIProvider();
  if (!provider) return template("No AI provider is configured or reachable, so this draft comes from the deterministic template.");

  const res = await generateAiEmail(provider, ctx, variant);
  if (!res.ok) {
    console.warn(`[generate] AI draft rejected after ${res.attempts} attempt(s): ${res.error}`);
    return template(`${res.error.slice(0, 300)} The deterministic template was used instead.`);
  }
  const removed = res.email.removed ?? [];
  return {
    ok: true,
    data: { ...res.email, removed, source: "ai", fallbackReason: null },
    message: removed.length ? `AI draft generated; the fact check removed ${removed.length} unsupported sentence(s)` : "AI draft generated and fact-checked",
  };
}
