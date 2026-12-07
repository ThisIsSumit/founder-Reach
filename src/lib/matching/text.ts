/** Text helpers for keyword matching. Pure and dependency-free. */

/** Lowercase, unify quotes and separators. Keeps characters that matter in tech terms (+ # .). */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[-_/]+/g, " ")
    .replace(/[^a-z0-9+#.' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const patternCache = new Map<string, RegExp>();

/**
 * True if `term` appears in `text` as whole words (an optional plural "s"/"es" is
 * allowed), after normalising both. "API" matches "APIs"; "go" does not match "google".
 */
export function containsTerm(text: string, term: string): boolean {
  const t = normalize(term).replace(/\.+$/, "");
  if (!t) return false;
  let re = patternCache.get(t);
  if (!re) {
    re = new RegExp(`(?:^|[^a-z0-9+#])${escape(t)}(?:s|es)?(?![a-z0-9+#])`);
    patternCache.set(t, re);
  }
  return re.test(normalize(text));
}

/** Terms from `terms` found in `text`, in the order given, de-duplicated. */
export function findTerms(text: string, terms: readonly string[]): string[] {
  return [...new Set(terms.filter((t) => containsTerm(text, t)))];
}

/** "a", "a and b", "a, b and c". */
export function humanList(items: string[], max = 3): string {
  const xs = items.slice(0, max);
  if (xs.length <= 1) return xs.join("");
  return `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`;
}

export const quote = (s: string, max = 70) => `“${s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s}”`;
