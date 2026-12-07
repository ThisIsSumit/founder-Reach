import { squash } from "@/lib/resume/normalize";

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘" };

/** Visible text of an HTML page, approximately: scripts/styles removed, tags stripped, entities decoded. */
export function pageText(html: string): string {
  return html
    .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    // Quoted attribute values may contain ">" (e.g. Wikipedia's data-mw JSON).
    .replace(/<(?:[^>"']|"[^"]*"|'[^']*')*>/g, " ")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(Number.parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, name: string) => ENTITIES[name.toLowerCase()] ?? m)
    // Wikipedia citation markers such as [12] or [citation needed].
    // Collapse whitespace first: stripped <sup> tags leave "[ 4 ]".
    .replace(/\s+/g, " ")
    // Citation and note markers: [12], [a], [citation needed].
    .replace(/\[ ?(?:\d+|[a-z]|[a-z][a-z ]{2,30}) ?\]/gi, " ")
    .replace(/\s+/g, " ");
}

/**
 * True if the excerpt's letters and digits appear contiguously in the page text,
 * ignoring case, punctuation, quotes and spacing (so curly vs straight quotes match).
 */
export function excerptFound(excerpt: string, text: string): boolean {
  const e = squash(excerpt);
  return e.length >= 8 && squash(text).includes(e);
}

/** True if the raw HTML links to (or mentions) the URL, ignoring scheme, `www.` and a trailing slash. */
export function linkPresent(target: string, html: string): boolean {
  const norm = (s: string) => s.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");
  const t = norm(target);
  const hrefs = html.match(/href\s*=\s*["']([^"']+)["']/gi) ?? [];
  if (hrefs.some((h) => norm(h.replace(/^href\s*=\s*["']|["']$/gi, "")) === t)) return true;
  // Fallback for URLs printed outside href (e.g. JSON data): the match must end at a URL
  // boundary, so ".../in/someone" does not match ".../in/someone-else".
  const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
  return new RegExp(String.raw`${escaped}(?![\w-])`, "i").test(html.replaceAll(String.raw`\/`, "/"));
}
