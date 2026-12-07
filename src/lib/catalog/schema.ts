import { z } from "zod";
import { CITIES, INDUSTRIES, SIZE_BANDS } from "@/lib/constants";

/**
 * Shape of data/catalog/startups.json — the hand-researched catalog.
 * Every non-trivial value must be backed by an evidence item whose excerpt is
 * copied verbatim from `source_url`; scripts/catalog-verify.ts checks this.
 */

export const EVIDENCE_FIELDS = [
  "what_it_does",
  "founded_year",
  "headquarters",
  "founders",
  "listing_status",
  "funding_stage",
  "employees",
  "website",
  "legal_name",
  "designation",
  "founded",
  "education",
  "prior_work",
  "other",
] as const;
export type EvidenceField = (typeof EVIDENCE_FIELDS)[number];

const url = z.url({ protocol: /^https$/ });

export const evidenceSchema = z.object({
  field: z.enum(EVIDENCE_FIELDS),
  /** Our neutral restatement of what the excerpt says. Shown to users. */
  claim: z.string().min(10).max(300),
  source_url: url,
  /** Verbatim text from the source page. */
  excerpt: z.string().min(8).max(400),
});
export type Evidence = z.infer<typeof evidenceSchema>;

/** Fields whose values must be supported by evidence of the given kinds. */
export const FIELD_EVIDENCE: Record<string, readonly EvidenceField[]> = {
  founded_year: ["founded_year"],
  hq_city: ["headquarters"],
  stage: ["funding_stage", "listing_status"],
  size_band: ["employees"],
  legal_name: ["legal_name"],
  description: ["what_it_does"],
};

const linkSchema = z.object({ url, linked_from: url }).nullable();

export const founderSchema = z.object({
  full_name: z.string().min(2).max(120),
  designation: z.string().min(2).max(120),
  linkedin: linkSchema,
  website: linkSchema,
  evidence: z.array(evidenceSchema).min(1),
  contact: z.object({
    /** Only an address printed on an official page as this person's contact. */
    public_email: z.email().nullable(),
    email_source_url: url.nullable(),
    sources_checked: z.array(url).min(1),
  }),
});
export type CatalogFounder = z.infer<typeof founderSchema>;

export const STAGE_VALUES = ["pre_seed", "seed", "series_a", "series_b", "series_c_plus", "public", "bootstrapped"] as const;

export const startupSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: z.string().min(1).max(120),
  legal_name: z.string().max(200).nullable(),
  website: url,
  domain: z.string().regex(/^[a-z0-9.-]+\.[a-z]{2,}$/),
  industry: z.enum(INDUSTRIES),
  tags: z.array(z.string().min(2).max(40)).max(8),
  stage: z.enum(STAGE_VALUES).nullable(),
  hq_city: z.union([z.enum(CITIES), z.literal("San Francisco")]).nullable(),
  founded_year: z.number().int().min(1990).max(2100).nullable(),
  size_band: z.enum(SIZE_BANDS).nullable(),
  description: z.string().min(20).max(400),
  evidence: z.array(evidenceSchema).min(1),
  founders: z.array(founderSchema),
});
export type CatalogStartup = z.infer<typeof startupSchema>;

export const catalogSchema = z.object({
  researched_at: z.iso.date(),
  method: z.string(),
  startups: z.array(startupSchema).min(1),
});
export type Catalog = z.infer<typeof catalogSchema>;

/** Result of re-checking one excerpt against its live page. */
export const checkSchema = z.object({
  source_url: z.string(),
  excerpt: z.string(),
  ok: z.boolean(),
  reason: z.enum(["found", "not_found", "http_error", "fetch_failed", "link_found", "link_not_found"]),
  status: z.number().nullable(),
});
export type Check = z.infer<typeof checkSchema>;

export const verificationReportSchema = z.object({
  checked_at: z.iso.date(),
  checks: z.array(checkSchema),
  websites: z.array(z.object({ url: z.string(), ok: z.boolean(), status: z.number().nullable() })),
});
export type VerificationReport = z.infer<typeof verificationReportSchema>;

export const checkKey = (sourceUrl: string, excerpt: string) => `${sourceUrl}\u0000${excerpt}`;
