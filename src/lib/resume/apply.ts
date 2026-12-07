import { squash } from "./normalize";
import { CONTACT_KEYS, LIST_KEYS, type ContactKey, type ListKey, type ParsedResume } from "./types";
import type { EducationItem, ExperienceItem, ProjectItem } from "@/lib/validation/profile";

/** Selection keys look like "contact.full_name" or "skills.3". */
export type SelectionKey = `contact.${ContactKey}` | `${ListKey}.${number}`;

export type ProfileSnapshot = {
  full_name: string | null;
  headline: string | null;
  location: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  portfolio_url: string | null;
  education: EducationItem[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  skills: string[];
  achievements: string[];
  interests: string[];
  field_sources: Record<string, "resume" | "user">;
};

export type ProfilePatch = Partial<Omit<ProfileSnapshot, "field_sources">> & { field_sources?: ProfileSnapshot["field_sources"] };

/**
 * Pure merge of the user's selected resume items into their profile.
 * - Contact fields: replace with the resume value (only selected ones).
 * - Lists: append items not already present; never delete existing entries.
 * Returns the patch plus a count of what changed.
 */
export function buildProfilePatch(
  profile: ProfileSnapshot,
  parsed: ParsedResume,
  selection: readonly string[],
): { patch: ProfilePatch; added: number } {
  const selected = new Set(selection);
  const patch: ProfilePatch = {};
  const changed = new Set<string>();
  let added = 0;

  for (const key of CONTACT_KEYS) {
    const f = parsed.contact[key];
    if (f && selected.has(`contact.${key}`) && f.value !== profile[key]) {
      patch[key] = f.value;
      changed.add(key);
      added++;
    }
  }

  const pick = <T>(key: ListKey, items: T[]) => items.filter((_, i) => selected.has(`${key}.${i}`));

  // Tag-style lists
  for (const key of ["skills", "achievements", "interests"] as const) {
    const existing = profile[key];
    const seen = new Set(existing.map((s) => s.toLowerCase()));
    const next = [...existing];
    for (const item of pick(key, parsed[key])) {
      if (!seen.has(item.value.toLowerCase())) {
        seen.add(item.value.toLowerCase());
        next.push(item.value);
        added++;
      }
    }
    if (next.length !== existing.length) {
      patch[key] = next;
      changed.add(key);
    }
  }

  // Structured lists, de-duplicated by identity fields.
  const eduKey = (e: { institution: string; degree: string }) => `${squash(e.institution)}|${squash(e.degree)}`;
  const expKey = (e: { company: string; role: string }) => `${squash(e.company)}|${squash(e.role)}`;
  const projKey = (p: { name: string }) => squash(p.name);

  const mergeList = <P, T>(existing: P[], incoming: T[], keyP: (x: P) => string, keyT: (x: T) => string, map: (x: T) => P) => {
    const seen = new Set(existing.map(keyP));
    const next = [...existing];
    for (const item of incoming) {
      const k = keyT(item);
      if (!seen.has(k)) {
        seen.add(k);
        next.push(map(item));
        added++;
      }
    }
    return next;
  };

  const education = mergeList(profile.education, pick("education", parsed.education), eduKey, eduKey, (e) => ({
    institution: e.institution,
    degree: e.degree,
    field: e.field,
    start: e.start,
    end: e.end,
    grade: e.grade,
  }));
  if (education.length !== profile.education.length) {
    patch.education = education;
    changed.add("education");
  }

  const experience = mergeList(profile.experience, pick("experience", parsed.experience), expKey, expKey, (e) => ({
    company: e.company,
    role: e.role,
    start: e.start,
    end: e.end,
    summary: e.summary,
  }));
  if (experience.length !== profile.experience.length) {
    patch.experience = experience;
    changed.add("experience");
  }

  const projects = mergeList(profile.projects, pick("projects", parsed.projects), projKey, projKey, (p) => ({
    name: p.name,
    description: p.description,
    tech: p.tech,
    url: p.url,
  }));
  if (projects.length !== profile.projects.length) {
    patch.projects = projects;
    changed.add("projects");
  }

  if (changed.size > 0) {
    const sources = { ...profile.field_sources };
    for (const k of changed) sources[k] = "resume";
    patch.field_sources = sources;
  }
  return { patch, added };
}

/** Default selection: everything, except contact fields the user already filled differently. */
export function defaultSelection(profile: ProfileSnapshot, parsed: ParsedResume): string[] {
  const keys: string[] = [];
  for (const key of CONTACT_KEYS) {
    const f = parsed.contact[key];
    if (f && !profile[key]) keys.push(`contact.${key}`);
  }
  for (const key of LIST_KEYS) parsed[key].forEach((_, i) => keys.push(`${key}.${i}`));
  return keys;
}
