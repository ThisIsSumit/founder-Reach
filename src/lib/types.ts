import type { Database } from "@/types/database";
import type { EducationItem, ExperienceItem, ProjectItem } from "@/lib/validation/profile";

type Tables = Database["public"]["Tables"];

export type ProfileRow = Tables["profiles"]["Row"];
export type Profile = Omit<ProfileRow, "education" | "experience" | "projects" | "field_sources"> & {
  education: EducationItem[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  field_sources: Record<string, "resume" | "user">;
};

/** A claim about a catalog record, with the verbatim quote that supports it (re-checked by scripts/catalog-verify.ts). */
export type CatalogEvidence = {
  field: string;
  claim: string;
  source_url: string;
  excerpt: string;
  verified: boolean;
  checked_at: string;
};
export type Startup = Omit<Tables["startups"]["Row"], "evidence"> & { evidence: CatalogEvidence[] };
export type FounderBackgroundItem = { type: "education" | "work"; title: string; org: string; source_url?: string };
export type Founder = Omit<Tables["founders"]["Row"], "background" | "evidence"> & {
  background: FounderBackgroundItem[];
  evidence: CatalogEvidence[];
};
export type FounderWithStartup = Founder & { startup: Startup };
export type Outreach = Tables["outreach"]["Row"];
export type EmailDraft = Tables["email_drafts"]["Row"];
export type ActivityEvent = Tables["activity_events"]["Row"];

/** Server action result — never claims success unless the write succeeded. */
export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };
