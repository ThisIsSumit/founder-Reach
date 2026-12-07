import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { ResumePanel } from "@/components/profile/resume-panel";

export const metadata: Metadata = { title: "Set up your profile" };

export default async function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  const { profile } = await requireProfile();
  const { step: rawStep } = await searchParams;
  const requested = Number(typeof rawStep === "string" ? rawStep : NaN);
  // Default to the first step not yet completed; never allow jumping past it.
  const firstIncomplete = Math.min(profile.onboarding_step + 1, 4);
  const maxReachable = profile.onboarding_completed_at ? 4 : firstIncomplete;
  const valid = Number.isInteger(requested) && requested >= 1 && requested <= maxReachable;
  // Always keep the step in the URL so a refresh (e.g. after a resume upload)
  // stays on the same step instead of silently jumping ahead.
  if (!valid) redirect(`/onboarding?step=${firstIncomplete}`);

  return (
    <OnboardingFlow
      profile={profile}
      step={requested}
      maxReachable={maxReachable}
      resumeSlot={<ResumePanel profile={profile} applyLabel="Add to profile & continue" onAppliedHref="/onboarding?step=2" />}
    />
  );
}
