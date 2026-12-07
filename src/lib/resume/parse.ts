import { toLines } from "./normalize";
import { splitSections, type Section, type SectionKey } from "./sections";
import { parseContact } from "./contact";
import { parseEducation, parseExperience, parseProjects } from "./entries";
import { parseLineList, parseTagList } from "./lists";
import { enforceGrounding } from "./grounding";
import { PARSER_VERSION, type ParsedResume } from "./types";

/**
 * Deterministic resume parser. Pure function: text in, structured + evidenced
 * data out. Missing sections stay empty — nothing is guessed.
 */
export function parseResume(text: string): ParsedResume {
  const sections = splitSections(toLines(text));
  const warnings: string[] = [];
  const linesOf = (key: SectionKey) => sections.filter((s: Section) => s.key === key).flatMap((s) => s.lines);

  const found = Array.from(new Set(sections.filter((s) => s.key !== "header" && s.key !== "other").map((s) => s.key)));
  if (found.length === 0) {
    warnings.push("No standard section headings (Education, Experience, Skills…) were recognised. Fill in your profile manually.");
  }

  const parsed: ParsedResume = {
    parserVersion: PARSER_VERSION,
    contact: parseContact(linesOf("header"), text),
    education: parseEducation(linesOf("education"), warnings).slice(0, 10),
    experience: parseExperience(linesOf("experience"), warnings).slice(0, 15),
    projects: parseProjects(linesOf("projects"), warnings).slice(0, 15),
    skills: parseTagList(linesOf("skills"), 60),
    achievements: parseLineList(linesOf("achievements"), 20),
    interests: parseTagList(linesOf("interests"), 30),
    sectionsFound: found,
    warnings,
  };

  for (const key of ["education", "experience", "skills", "projects"] as const) {
    if (!found.includes(key)) parsed.warnings.push(`No ${key} section found.`);
  }
  return enforceGrounding(parsed, text);
}
