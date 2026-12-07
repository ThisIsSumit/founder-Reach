import type { Line } from "./normalize";

export type SectionKey =
  | "header"
  | "summary"
  | "education"
  | "experience"
  | "projects"
  | "skills"
  | "achievements"
  | "interests"
  | "other";

/** Normalised heading text → section. Unknown headings start an "other" section so their lines don't leak. */
const HEADINGS: Record<string, SectionKey> = {
  summary: "summary", "professional summary": "summary", profile: "summary", "career objective": "summary", objective: "summary", about: "summary", "about me": "summary",
  education: "education", "academic background": "education", academics: "education", "educational qualifications": "education", qualifications: "education", "academic qualifications": "education",
  experience: "experience", "work experience": "experience", "professional experience": "experience", employment: "experience", "employment history": "experience", internships: "experience", internship: "experience", "internship experience": "experience", "work history": "experience", "relevant experience": "experience",
  projects: "projects", "academic projects": "projects", "personal projects": "projects", "key projects": "projects", "selected projects": "projects", "technical projects": "projects", "side projects": "projects",
  skills: "skills", "technical skills": "skills", "skills and tools": "skills", "skills & tools": "skills", "core skills": "skills", "key skills": "skills", "technologies": "skills", "tech stack": "skills", "skills summary": "skills", "technical proficiency": "skills",
  achievements: "achievements", "achievements and awards": "achievements", "achievements & awards": "achievements", awards: "achievements", "honors and awards": "achievements", "honours and awards": "achievements", certifications: "achievements", "certifications and achievements": "achievements", certificates: "achievements", "licenses and certifications": "achievements", publications: "achievements", accomplishments: "achievements",
  interests: "interests", hobbies: "interests", "hobbies and interests": "interests", "interests and hobbies": "interests", "areas of interest": "interests", "extracurricular interests": "interests",
  "positions of responsibility": "other", "extracurricular activities": "other", "extra curricular activities": "other", "extra-curricular activities": "other", activities: "other", languages: "other", "spoken languages": "other", references: "other", declaration: "other", "personal details": "other", leadership: "other", volunteering: "other", "co-curricular activities": "other", coursework: "other", "relevant coursework": "other",
};

function headingKey(text: string): SectionKey | null {
  if (text.length > 48 || text.split(/\s+/).length > 5) return null;
  const norm = text
    .toLowerCase()
    .replace(/[:•|_]+/g, " ")
    .replace(/[^a-z&\- ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return HEADINGS[norm] ?? null;
}

export type Section = { key: SectionKey; heading: string; lines: Line[] };

export function splitSections(lines: Line[]): Section[] {
  const sections: Section[] = [{ key: "header", heading: "", lines: [] }];
  for (const line of lines) {
    const key = line.bullet ? null : headingKey(line.text);
    if (key) sections.push({ key, heading: line.text, lines: [] });
    else sections[sections.length - 1].lines.push(line);
  }
  return sections;
}
