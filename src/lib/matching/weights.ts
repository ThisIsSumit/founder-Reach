import { COMPONENT_KEYS, type ComponentKey, type Weights } from "./types";

/** Bump when scoring logic changes so stored snapshots are recomputed. */
export const ALGORITHM_VERSION = "1.0.2";

/** Default weights (AGENTS.md §10). Must sum to 1. */
export const DEFAULT_WEIGHTS: Weights = {
  skills: 0.25,
  industry: 0.2,
  experience: 0.2,
  interests: 0.15,
  projects: 0.1,
  preferences: 0.1,
};

export const COMPONENT_LABELS: Record<ComponentKey, string> = {
  skills: "Skills overlap",
  industry: "Industry alignment",
  experience: "Experience relevance",
  interests: "Shared interests",
  projects: "Project & technical alignment",
  preferences: "Career & company preferences",
};

/** Throws unless every component has a finite, non-negative weight and they sum to 1. */
export function validateWeights(weights: Weights): Weights {
  for (const key of COMPONENT_KEYS) {
    const w = weights[key];
    if (typeof w !== "number" || !Number.isFinite(w) || w < 0) throw new Error(`Invalid weight for ${key}: ${String(w)}`);
  }
  const extra = Object.keys(weights).filter((k) => !(COMPONENT_KEYS as readonly string[]).includes(k));
  if (extra.length) throw new Error(`Unknown weight keys: ${extra.join(", ")}`);
  const total = COMPONENT_KEYS.reduce((sum, k) => sum + weights[k], 0);
  if (Math.abs(total - 1) > 1e-6) throw new Error(`Weights must sum to 1 (got ${total.toFixed(4)})`);
  return weights;
}
