import { ResumeUpload } from "@/components/profile/resume-upload";
import { ResumeReview } from "@/components/profile/resume-review";
import { parsedResumeSchema } from "@/lib/resume/types";
import { aiProcessorLabel } from "@/lib/ai";
import type { ProfileSnapshot } from "@/lib/resume/apply";
import type { Profile } from "@/lib/types";

export function toSnapshot(p: Profile): ProfileSnapshot {
  return {
    full_name: p.full_name,
    headline: p.headline,
    location: p.location,
    linkedin_url: p.linkedin_url,
    github_url: p.github_url,
    portfolio_url: p.portfolio_url,
    education: p.education,
    experience: p.experience,
    projects: p.projects,
    skills: p.skills,
    achievements: p.achievements,
    interests: p.interests,
    field_sources: p.field_sources,
  };
}

/** Server component: upload + (if parsed) the review list. */
export function ResumePanel({
  profile,
  applyLabel,
  onAppliedHref,
}: {
  profile: Profile;
  applyLabel?: string;
  onAppliedHref?: string;
}) {
  const parsed = parsedResumeSchema.safeParse(profile.resume_parsed);
  return (
    <div className="space-y-6">
      <ResumeUpload
        hasResume={Boolean(profile.resume_path)}
        filename={profile.resume_filename}
        uploadedAt={profile.resume_uploaded_at}
        resumeText={profile.resume_text}
        aiProcessor={aiProcessorLabel()}
      />
      {profile.resume_path && parsed.success ? (
        <ResumeReview
          // Remount when a new parse arrives so the default selection is recomputed.
          key={profile.resume_parsed_at ?? "none"}
          parsed={parsed.data}
          profile={toSnapshot(profile)}
          appliedAt={profile.resume_applied_at}
          applyLabel={applyLabel}
          nextHref={onAppliedHref}
        />
      ) : null}
    </div>
  );
}
