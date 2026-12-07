import type { MatchReason } from "@/lib/matching";

/** Where a fact came from. Every sentence a generator writes must trace back to facts. */
export type FactKind = "user" | "founder" | "company" | "match";

/**
 * One fact a generator may use. `id` is stable for a given profile + founder
 * (U = you, F = founder, C = company, M = common ground found by matching).
 */
export type EmailFact = {
  id: string;
  kind: FactKind;
  label: string;
  text: string;
  source_url: string | null;
};

export type EmailContext = {
  user: {
    fullName: string;
    firstName: string;
    headline: string;
    targetRoles: string[];
    skills: string[];
    experience: { role: string; company: string; summary: string }[];
    education: { institution: string; degree: string; field: string }[];
    projects: { name: string; description: string; tech: string[] }[];
    links: string[];
  };
  founder: { fullName: string; firstName: string; designation: string };
  company: { name: string; industry: string; summary: string; recordType: "verified" | "unverified" | "sample" };
  /** Match reasons (strongest first), each grounded in evidence from both sides. */
  reasons: MatchReason[];
  facts: EmailFact[];
};

export type GeneratedEmail = {
  subject: string;
  body: string;
  /** "template:<version>" or "<provider>:<model>". */
  generator: string;
  /** Facts the generator used, copied from the context. */
  facts: EmailFact[];
  /** Variant index used (template) or requested angle (AI); drives regeneration. */
  variant: number;
  /** Sentences the fact check deleted from an AI draft because the facts did not support them. */
  removed?: string[];
};

/** `match` is the offending text, when the issue is a specific phrase (lets the caller remove that sentence). */
export type GuardIssue = { code: string; message: string; match?: string };
