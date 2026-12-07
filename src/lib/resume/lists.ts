import type { Line } from "./normalize";
import type { ParsedField } from "./types";

const LABEL_RE = /^([A-Za-z][A-Za-z &/+-]{1,30}):\s*/;

/** "Languages: Python, Go" / "Go • Python" / "Python | Go" → individual tags. */
export function parseTagList(lines: Line[], maxItems: number): ParsedField[] {
  const out: ParsedField[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    const body = line.text.replace(LABEL_RE, "");
    for (const raw of body.split(/\s*[,•·|;]\s*|\s+-\s+/)) {
      const value = raw.replace(/^(and|&)\s+/i, "").replace(/[.]$/, "").trim();
      if (!value || value.length > 40 || value.split(/\s+/).length > 4) continue;
      const key = value.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ value, evidence: line.text, method: "rules" });
      if (out.length >= maxItems) return out;
    }
  }
  return out;
}

/** One item per line (achievements, certifications). */
export function parseLineList(lines: Line[], maxItems: number): ParsedField[] {
  return lines
    .map((l) => l.text.trim())
    .filter((t) => t.length >= 4)
    .slice(0, maxItems)
    .map((t) => ({ value: t.slice(0, 300), evidence: t, method: "rules" as const }));
}
