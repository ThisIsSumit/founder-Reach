import type { Line } from "./normalize";
import type { ParsedEducation, ParsedExperience, ParsedProject } from "./types";
import {
  ACTION_VERB_RE,
  DATE_RANGE_RE,
  DEGREE_RE,
  GRADE_RE,
  INSTITUTION_RE,
  LOCATION_RE,
  ROLE_RE,
  SINGLE_DATE_RE,
  URL_RE,
  splitDateRange,
  tidy,
} from "./patterns";

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const looksLikeSentence = (l: Line) => l.bullet || /[.!?]$/.test(l.text) || ACTION_VERB_RE.test(l.text) || words(l.text) > 12;

/* ------------------------------------------------------------------ education */

export function parseEducation(lines: Line[], warnings: string[]): ParsedEducation[] {
  const out: ParsedEducation[] = [];
  let current: ParsedEducation | null = null;

  const absorb = (entry: ParsedEducation, text: string) => {
    let rest = text;
    const range = splitDateRange(rest);
    if (range) {
      if (!entry.start) entry.start = range.start;
      if (!entry.end) entry.end = range.end;
      rest = range.rest;
    } else if (!entry.end) {
      const single = rest.match(SINGLE_DATE_RE);
      if (single && /(19|20)\d{2}/.test(single[0])) {
        entry.end = single[0].trim();
        rest = rest.replace(single[0], " ");
      }
    }
    const grade = rest.match(GRADE_RE);
    if (grade && !entry.grade) {
      entry.grade = grade[0].trim();
      rest = rest.replace(grade[0], " ");
    }
    return tidy(rest);
  };

  for (const line of lines) {
    if (line.bullet && current) {
      // Coursework/notes bullets: only mine them for dates/grades.
      absorb(current, line.text);
      continue;
    }
    const hasInstitution = INSTITUTION_RE.test(line.text);
    const degreeMatch = line.text.match(DEGREE_RE);

    if (hasInstitution && (!current || current.institution)) {
      // A degree and institution on the same line, e.g. "B.Tech in CSE, IIT Delhi, 2020-2024".
      current = { institution: "", degree: "", field: "", start: "", end: "", grade: "", evidence: line.text, method: "rules" };
      out.push(current);
      const rest = absorb(current, line.text);
      const parts = rest.split(/\s*[,|·–—]\s*/).filter(Boolean);
      const instIdx = parts.findIndex((p) => INSTITUTION_RE.test(p));
      const degIdx = parts.findIndex((p) => DEGREE_RE.test(p));
      if (degIdx >= 0 && degIdx !== instIdx) {
        current.institution = tidy(parts.slice(instIdx).filter((_, i) => i + instIdx !== degIdx).join(", "));
        assignDegree(current, parts[degIdx]);
      } else {
        current.institution = rest;
      }
      continue;
    }

    if (current) {
      current.evidence = `${current.evidence}\n${line.text}`.slice(0, 1200);
      const rest = absorb(current, line.text);
      if (degreeMatch && !current.degree) assignDegree(current, rest);
      continue;
    }

    if (degreeMatch) {
      warnings.push(`Found a qualification ("${line.text.slice(0, 60)}") but no institution name — add it manually.`);
    }
  }
  return out.filter((e) => e.institution.length > 0);
}

function assignDegree(entry: ParsedEducation, text: string) {
  const m = text.match(DEGREE_RE);
  if (!m) return;
  const after = text.slice((m.index ?? 0) + m[0].length);
  // Degree may include a board in parentheses: "Class XII (CBSE)".
  const paren = after.match(/^\s*(\([^)]{1,30}\))/);
  entry.degree = tidy(m[0] + (paren ? ` ${paren[1]}` : ""));
  const fieldText = tidy((paren ? after.slice(paren[0].length) : after).replace(/^\s*(in|of)\s+/i, "").replace(/^\s*[,–—-]\s*/, ""));
  if (fieldText && words(fieldText) <= 10) entry.field = fieldText;
}

/* ------------------------------------------------------------------ experience */

function splitHeader(text: string) {
  return text
    .split(/\s*(?:\||—|–|\s-\s|,|@|\bat\b)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseExperience(lines: Line[], warnings: string[]): ParsedExperience[] {
  // Entry headers: a line with a date range, plus a short non-sentence line directly above it.
  const isHeader = new Array(lines.length).fill(false);
  lines.forEach((l, i) => {
    if (!l.bullet && DATE_RANGE_RE.test(l.text)) {
      isHeader[i] = true;
      const prev = lines[i - 1];
      if (prev && !isHeader[i - 1] && !looksLikeSentence(prev) && !DATE_RANGE_RE.test(prev.text) && words(prev.text) <= 8) isHeader[i - 1] = true;
    }
  });

  const out: ParsedExperience[] = [];
  let i = 0;
  while (i < lines.length) {
    if (!isHeader[i]) {
      i++;
      continue;
    }
    const headerLines: string[] = [];
    while (i < lines.length && isHeader[i]) headerLines.push(lines[i++].text);
    const body: string[] = [];
    while (i < lines.length && !isHeader[i]) body.push(lines[i++].text);

    let start = "";
    let end = "";
    const parts: string[] = [];
    for (const h of headerLines) {
      const range = splitDateRange(h);
      if (range) {
        start = range.start;
        end = range.end;
        parts.push(...splitHeader(range.rest));
      } else parts.push(...splitHeader(h));
    }
    const nonLocation = parts.filter((p) => !(LOCATION_RE.test(p) && words(p) <= 4) && !/^\(?remote\)?$/i.test(p));
    let roleIdx = nonLocation.findIndex((p) => ROLE_RE.test(p));
    let ambiguous = false;
    if (roleIdx < 0) {
      roleIdx = 0;
      ambiguous = true;
    }
    const role = nonLocation[roleIdx] ?? "";
    const company = nonLocation.find((_, idx) => idx !== roleIdx) ?? "";
    const evidence = [...headerLines, ...body].join("\n").slice(0, 1200);

    if (!role || !company) {
      warnings.push(`Could not tell the role and company apart in "${headerLines.join(" ").slice(0, 80)}" — add it manually.`);
      continue;
    }
    if (ambiguous) warnings.push(`Guessed role "${role}" at "${company}" — please check.`);
    out.push({ company: tidy(company), role: tidy(role), start, end, summary: body.join(" ").slice(0, 800), evidence, method: "rules" });
  }
  if (out.length === 0 && lines.length > 0) warnings.push("An experience section was found, but no dated entries could be read.");
  return out;
}

/* ------------------------------------------------------------------ projects */

const TECH_LINE_RE = /^(tech(?:nologies)?(?: stack| used)?|stack|built with|tools(?: used)?)\s*[:\-–]\s*/i;

function splitTech(s: string): string[] {
  return s
    .split(/\s*[,|•·;]\s*/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && t.length <= 40 && words(t) <= 4);
}

export function parseProjects(lines: Line[], warnings: string[]): ParsedProject[] {
  const out: ParsedProject[] = [];
  let current: ParsedProject | null = null;
  for (const line of lines) {
    const text = line.text;
    if (current && TECH_LINE_RE.test(text)) {
      current.tech.push(...splitTech(text.replace(TECH_LINE_RE, "")));
      current.evidence += `\n${text}`;
      continue;
    }
    const isHeader = !looksLikeSentence(line) && words(text) <= 14 && (words(text) <= 8 || /[|–—]/.test(text));
    if (isHeader) {
      const urls = [...text.matchAll(URL_RE)].map((m) => m[1]).filter((u) => /\//.test(u) || /^https?:/i.test(u));
      let rest = text;
      for (const u of urls) rest = rest.replace(u, " ");
      const range = splitDateRange(rest);
      if (range) rest = range.rest;
      const [namePart, ...techParts] = rest.split(/\s*(?:\||—|–|\s-\s)\s*/);
      const name = tidy(namePart ?? "");
      if (!name) continue;
      current = {
        name,
        description: "",
        tech: splitTech(techParts.join(", ")),
        url: urls[0] ? (/^https?:/i.test(urls[0]) ? urls[0] : `https://${urls[0]}`) : null,
        evidence: text,
        method: "rules",
      };
      out.push(current);
      continue;
    }
    if (current) {
      current.description = `${current.description} ${text}`.trim().slice(0, 800);
      current.evidence = `${current.evidence}\n${text}`.slice(0, 1200);
    }
  }
  for (const p of out) p.tech = Array.from(new Set(p.tech)).slice(0, 20);
  if (out.length === 0 && lines.length > 0) warnings.push("A projects section was found, but no project titles could be identified.");
  return out;
}
