/**
 * Text clean-up for PDF-extracted resumes. Keeps line structure, which the
 * section parser relies on.
 */
export type Line = { text: string; bullet: boolean };

const BULLET_RE = /^[\s]*([•▪●◦■□►▸‣⁃✓✔➢➤*·-]|\d{1,2}[.)])\s+/u;
const BULLET_ONLY_RE = /^[\s•▪●◦■□►▸‣⁃✓✔➢➤*·-]+$/u;

export function cleanText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/\u0000/g, "")
    .replace(/[   \t]/g, " ")
    .replace(/ﬁ/g, "fi")
    .replace(/ﬂ/g, "fl")
    .replace(/ﬀ/g, "ff")
    .replace(/[​-‍﻿]/g, "")
    .replace(/[ ]{2,}/g, " ");
}

/**
 * Split into lines, strip leading bullet glyphs (remembering they were there),
 * drop bullet-only lines and re-join lines that PDF wrapping broke apart.
 */
export function toLines(text: string): Line[] {
  const out: Line[] = [];
  let pendingBullet = false;
  for (const rawLine of cleanText(text).split("\n")) {
    // Cap line length: bounds regex work on adversarial input.
    const trimmed = rawLine.trim().slice(0, 400);
    if (!trimmed) continue;
    if (BULLET_ONLY_RE.test(trimmed)) {
      // Some PDFs emit the bullet glyph on its own line.
      pendingBullet = true;
      continue;
    }
    const bullet = pendingBullet || BULLET_RE.test(trimmed);
    pendingBullet = false;
    const content = trimmed.replace(BULLET_RE, "").trim();

    const prev = out[out.length - 1];
    // Continuation of a wrapped line: starts lowercase, or previous ended with a hyphen/comma.
    // URLs/emails on their own line are kept separate (common in resume headers).
    const looksLikeLink = /^(https?:|www\.|[^\s@]+@|[a-z0-9-]+\.(com|in|dev|io|me|org|net|co|app|ai)\b)/i.test(content);
    const continues =
      prev &&
      !bullet &&
      !looksLikeLink &&
      (/^[a-z(]/.test(content) || /[,\-–&|]$/.test(prev.text) || /\b(and|of|the|for|with|to|in)$/i.test(prev.text));
    if (continues) {
      prev.text = (/-$/.test(prev.text) && /^[a-z]/.test(content) ? prev.text.slice(0, -1) + content : `${prev.text} ${content}`).slice(0, 1200);
    } else {
      out.push({ text: content, bullet });
    }
  }
  return out;
}

/** Lowercase alphanumerics only — used for headings and grounding comparisons. */
export function squash(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/https?:\/\//g, "")
    .replace(/www\./g, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
}
