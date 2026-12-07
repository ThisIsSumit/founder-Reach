/**
 * Inputs and outputs of the matching engine. Inputs are structural so the engine
 * can be used with DB rows (Profile, Startup, Founder) or plain test fixtures.
 */

export const COMPONENT_KEYS = ["skills", "industry", "experience", "interests", "projects", "preferences"] as const;
export type ComponentKey = (typeof COMPONENT_KEYS)[number];
export type Weights = Record<ComponentKey, number>;

export type MatchProfile = {
  headline?: string | null;
  skills: string[];
  interests: string[];
  target_roles: string[];
  preferred_industries: string[];
  preferred_stages: string[];
  preferred_locations: string[];
  preferred_company_sizes: string[];
  education: { institution: string; degree?: string; field?: string }[];
  experience: { company: string; role: string; summary?: string }[];
  projects: { name: string; description?: string; tech?: string[] }[];
};

type EvidenceLike = { field: string; claim: string; source_url: string };

export type MatchStartup = {
  id: string;
  name: string;
  industry: string;
  tags: string[];
  description: string;
  stage: string | null;
  hq_city: string | null;
  size_band: string | null;
  source_url: string;
  evidence: EvidenceLike[];
};

export type MatchFounder = {
  id: string;
  full_name: string;
  bio: string | null;
  interests: string[];
  background: { type: string; title: string; org: string; source_url?: string }[];
  evidence: EvidenceLike[];
  source_urls: string[];
};

/** One concrete link between the user's profile and the company/founder. */
export type MatchEvidence = {
  /** What in the user's profile matched, e.g. `skills: PyTorch, NLP`. */
  you: string;
  /** What in the catalog record matched, e.g. `tag "LLMs"`. */
  them: string;
  /** Public source for the catalog side, when there is one. */
  source_url: string | null;
};

export type ComponentStatus =
  /** Both sides had data; the score reflects how well they align (0 is a real "no overlap"). */
  | "scored"
  /** The user's profile has nothing to compare for this factor. */
  | "no_user_data"
  /** Public sources say nothing comparable about this company or founder. */
  | "no_company_data";

export type ComponentResult = {
  key: ComponentKey;
  label: string;
  weight: number;
  /** 0–100. */
  score: number;
  /** weight × score, i.e. points added to the final 0–100 score. */
  contribution: number;
  status: ComponentStatus;
  /** One-line explanation of how the score was reached. */
  summary: string;
  evidence: MatchEvidence[];
};

export type MatchReason = { component: ComponentKey; text: string; evidence: MatchEvidence };

export type Confidence = "high" | "medium" | "low";

export type MatchResult = {
  startup_id: string;
  founder_id: string | null;
  /** 0–100, = Σ weight × component score. */
  score: number;
  confidence: Confidence;
  /** Share of the total weight for which both sides had data (0–1). */
  coverage: number;
  components: ComponentResult[];
  /** Up to three strongest evidence-backed reasons. Empty when nothing aligns. */
  reasons: MatchReason[];
  /** What is unknown, on either side, and so was not counted as a match. */
  missing: string[];
  weights: Weights;
  algorithm_version: string;
};
