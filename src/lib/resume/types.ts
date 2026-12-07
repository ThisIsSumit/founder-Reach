import { z } from "zod";

export const PARSER_VERSION = "rules-1.0";

/** Every extracted value carries the resume text it came from. */
const evidence = {
  evidence: z.string().max(1200),
  method: z.enum(["rules", "ai"]).default("rules"),
};

const str = (max: number) => z.string().max(max).default("");

export const parsedFieldSchema = z.object({ value: z.string().max(300), ...evidence });

export const parsedEducationSchema = z.object({
  institution: z.string().min(1).max(160),
  degree: str(160),
  field: str(160),
  start: str(20),
  end: str(20),
  grade: str(40),
  ...evidence,
});

export const parsedExperienceSchema = z.object({
  company: z.string().min(1).max(160),
  role: z.string().min(1).max(160),
  start: str(20),
  end: str(20),
  summary: str(800),
  ...evidence,
});

export const parsedProjectSchema = z.object({
  name: z.string().min(1).max(160),
  description: str(800),
  tech: z.array(z.string().max(60)).max(20).default([]),
  url: z.string().max(300).nullable().default(null),
  ...evidence,
});

export const parsedResumeSchema = z.object({
  parserVersion: z.string(),
  contact: z.object({
    full_name: parsedFieldSchema.nullable(),
    headline: parsedFieldSchema.nullable(),
    location: parsedFieldSchema.nullable(),
    linkedin_url: parsedFieldSchema.nullable(),
    github_url: parsedFieldSchema.nullable(),
    portfolio_url: parsedFieldSchema.nullable(),
  }),
  education: z.array(parsedEducationSchema).max(10),
  experience: z.array(parsedExperienceSchema).max(15),
  projects: z.array(parsedProjectSchema).max(15),
  skills: z.array(parsedFieldSchema).max(60),
  achievements: z.array(parsedFieldSchema).max(20),
  interests: z.array(parsedFieldSchema).max(30),
  sectionsFound: z.array(z.string()).max(30),
  warnings: z.array(z.string().max(300)).max(50),
});

export type ParsedField = z.infer<typeof parsedFieldSchema>;
export type ParsedEducation = z.infer<typeof parsedEducationSchema>;
export type ParsedExperience = z.infer<typeof parsedExperienceSchema>;
export type ParsedProject = z.infer<typeof parsedProjectSchema>;
export type ParsedResume = z.infer<typeof parsedResumeSchema>;
export type ContactKey = keyof ParsedResume["contact"];
export type ListKey = "education" | "experience" | "projects" | "skills" | "achievements" | "interests";

export const CONTACT_KEYS: ContactKey[] = ["full_name", "headline", "location", "linkedin_url", "github_url", "portfolio_url"];
export const LIST_KEYS: ListKey[] = ["education", "experience", "projects", "skills", "achievements", "interests"];
