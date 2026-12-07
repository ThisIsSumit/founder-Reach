import { z } from "zod";
import { INDUSTRIES, SIZE_BANDS, STAGES } from "@/lib/constants";

const trimmed = (max: number) => z.string().trim().max(max);
/** Accepts "", null or an http(s) URL; outputs null or the URL (idempotent, so it can be re-parsed on the server). */
const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .nullable()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || /^https?:\/\/\S+$/i.test(v), "Enter a full URL starting with https://");

/** A short free-text tag (skill, interest...). */
const tag = z.string().trim().min(1).max(60);
const tagList = (max = 40) => z.array(tag).max(max).transform((xs) => Array.from(new Set(xs)));

export const educationItemSchema = z.object({
  institution: trimmed(160).min(1, "Institution is required"),
  degree: trimmed(160).default(""),
  field: trimmed(160).default(""),
  start: trimmed(20).default(""),
  end: trimmed(20).default(""),
  grade: trimmed(40).default(""),
});

export const experienceItemSchema = z.object({
  company: trimmed(160).min(1, "Company is required"),
  role: trimmed(160).min(1, "Role is required"),
  start: trimmed(20).default(""),
  end: trimmed(20).default(""),
  summary: trimmed(800).default(""),
});

export const projectItemSchema = z.object({
  name: trimmed(160).min(1, "Project name is required"),
  description: trimmed(800).default(""),
  tech: tagList(20).default([]),
  url: optionalUrl.default(null),
});

export type EducationItem = z.infer<typeof educationItemSchema>;
export type ExperienceItem = z.infer<typeof experienceItemSchema>;
export type ProjectItem = z.infer<typeof projectItemSchema>;

/** Onboarding step 2 — basics, education, experience. */
export const basicsSchema = z.object({
  full_name: trimmed(120).min(2, "Enter your name"),
  headline: trimmed(160).default(""),
  location: trimmed(120).default(""),
  linkedin_url: optionalUrl,
  github_url: optionalUrl,
  portfolio_url: optionalUrl,
  education: z.array(educationItemSchema).max(10),
  experience: z.array(experienceItemSchema).max(15),
});

/** Onboarding step 3 — skills, projects, achievements, interests. */
export const skillsSchema = z.object({
  skills: tagList(60),
  projects: z.array(projectItemSchema).max(15),
  achievements: z.array(trimmed(300).min(1)).max(20),
  interests: tagList(30),
});

/** Onboarding step 4 — what the user is looking for. */
export const preferencesSchema = z.object({
  target_roles: tagList(10),
  preferred_industries: z.array(z.enum(INDUSTRIES)).max(INDUSTRIES.length),
  preferred_stages: z.array(z.enum(STAGES.map((s) => s.value) as [string, ...string[]])).max(STAGES.length),
  preferred_locations: tagList(10),
  preferred_company_sizes: z.array(z.enum(SIZE_BANDS)).max(SIZE_BANDS.length),
});

export type BasicsInput = z.input<typeof basicsSchema>;
export type SkillsInput = z.input<typeof skillsSchema>;
export type PreferencesInput = z.input<typeof preferencesSchema>;
