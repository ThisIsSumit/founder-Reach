export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function initials(name: string | null | undefined): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "")).toUpperCase() || "?";
}

export function hostname(url: string | null | undefined): string {
  if (!url) return "";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Reduce a free-text query to characters that are safe inside a PostgREST
 * `or()` filter. Commas, parentheses, quotes, backslashes and LIKE wildcards
 * would otherwise change the filter's meaning or make it unparsable.
 */
export function sanitizeSearch(value: string) {
  return value
    // \p{M} keeps combining marks (e.g. Devanagari vowel signs) so Indic text survives.
    .replace(/[^\p{L}\p{M}\p{N}\s.&+'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}
