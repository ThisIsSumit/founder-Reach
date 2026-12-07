import { squash } from "./normalize";
import type { ParsedResume } from "./types";
import { CONTACT_KEYS } from "./types";

/**
 * A value is grounded if its alphanumeric content appears verbatim (ignoring
 * case, spacing, punctuation and URL scheme) somewhere in the resume text.
 */
export function isGrounded(value: string, sourceSquashed: string): boolean {
  const v = squash(value);
  return v.length === 0 || sourceSquashed.includes(v);
}

/**
 * Final safety net applied to every parse result (rules or AI): drop any value
 * that is not present in the resume. This is what guarantees we never invent
 * profile details.
 */
export function enforceGrounding(parsed: ParsedResume, resumeText: string): ParsedResume {
  const src = squash(resumeText);
  const dropped: string[] = [];
  const keep = (v: string, label: string) => {
    const ok = isGrounded(v, src);
    if (!ok) dropped.push(`${label}: "${v.slice(0, 50)}"`);
    return ok;
  };
  const clear = (v: string, label: string) => (keep(v, label) ? v : "");

  const contact = { ...parsed.contact };
  for (const k of CONTACT_KEYS) {
    const f = contact[k];
    if (f && !keep(f.value, k)) contact[k] = null;
  }

  const result: ParsedResume = {
    ...parsed,
    contact,
    education: parsed.education
      .filter((e) => keep(e.institution, "institution"))
      .map((e) => ({ ...e, degree: clear(e.degree, "degree"), field: clear(e.field, "field"), start: clear(e.start, "date"), end: clear(e.end, "date"), grade: clear(e.grade, "grade") })),
    experience: parsed.experience
      .filter((e) => keep(e.company, "company") && keep(e.role, "role"))
      .map((e) => ({ ...e, start: clear(e.start, "date"), end: clear(e.end, "date"), summary: clear(e.summary, "summary") })),
    projects: parsed.projects
      .filter((p) => keep(p.name, "project"))
      .map((p) => ({
        ...p,
        description: clear(p.description, "description"),
        tech: p.tech.filter((t) => keep(t, "tech")),
        url: p.url && keep(p.url, "url") ? p.url : null,
      })),
    skills: parsed.skills.filter((s) => keep(s.value, "skill")),
    achievements: parsed.achievements.filter((s) => keep(s.value, "achievement")),
    interests: parsed.interests.filter((s) => keep(s.value, "interest")),
  };
  if (dropped.length) {
    result.warnings = [...result.warnings, `Removed ${dropped.length} value(s) not found in the resume text: ${dropped.slice(0, 5).join("; ")}`];
  }
  return result;
}
