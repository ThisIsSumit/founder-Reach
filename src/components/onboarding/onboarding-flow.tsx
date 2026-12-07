"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition, type ReactNode } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { BasicsForm } from "@/components/profile/basics-form";
import { SkillsForm } from "@/components/profile/skills-form";
import { PreferencesForm } from "@/components/profile/preferences-form";
import { skipResumeStep } from "@/server/actions/profile";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";

const STEPS = [
  { n: 1, title: "Resume", description: "Upload a PDF. We pull out only what it says, show you where each item came from, and you choose what to keep." },
  { n: 2, title: "Basics", description: "Who you are, your education and experience." },
  { n: 3, title: "Skills & projects", description: "What you can do and what you've built." },
  { n: 4, title: "Preferences", description: "The kinds of startups and roles you want." },
];

export function OnboardingFlow({
  profile,
  step,
  maxReachable,
  resumeSlot,
}: {
  profile: Profile;
  step: number;
  maxReachable: number;
  resumeSlot: ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const current = STEPS[step - 1];
  const go = (n: number) => router.push(`/onboarding?step=${n}`);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          Step {step} of {STEPS.length}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">Set up your profile</h1>
        <Progress value={(step / STEPS.length) * 100} aria-label="Onboarding progress" />
      </div>

      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((s) => {
          const done = profile.onboarding_step >= s.n;
          const active = s.n === step;
          const reachable = s.n <= maxReachable;
          const content = (
            <>
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded-full border text-[11px]",
                  done ? "border-primary bg-primary text-primary-foreground" : active ? "border-primary text-primary" : "",
                )}
              >
                {done ? <Check className="size-3" /> : s.n}
              </span>
              {s.title}
            </>
          );
          const cls = cn(
            "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium",
            active ? "border-primary bg-accent text-accent-foreground" : "bg-card text-muted-foreground",
          );
          return (
            <li key={s.n}>
              {reachable && !active ? (
                <Link href={`/onboarding?step=${s.n}`} className={cn(cls, "hover:text-foreground")}>
                  {content}
                </Link>
              ) : (
                <div className={cls} aria-current={active ? "step" : undefined}>
                  {content}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <Card>
        <CardHeader>
          <CardTitle>{current.title}</CardTitle>
          <CardDescription>{current.description}</CardDescription>
        </CardHeader>
        <CardContent>
          {step === 1 ? (
            <div className="space-y-4">
              {resumeSlot}
              <div className="flex flex-wrap justify-end gap-2">
                {!profile.resume_path ? (
                  <Button
                    variant="ghost"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await skipResumeStep();
                        if (res.ok) go(2);
                        else toast.error(res.error);
                      })
                    }
                  >
                    {pending ? <Loader2 className="animate-spin" /> : null} Skip — I&apos;ll enter details manually
                  </Button>
                ) : (
                  <Button variant="ghost" onClick={() => go(2)}>
                    Continue without adding <ArrowRight />
                  </Button>
                )}
              </div>
            </div>
          ) : null}
          {step === 2 ? <BasicsForm profile={profile} advance submitLabel="Save & continue" onSaved={() => go(3)} /> : null}
          {step === 3 ? <SkillsForm profile={profile} advance submitLabel="Save & continue" onSaved={() => go(4)} /> : null}
          {step === 4 ? (
            <PreferencesForm
              profile={profile}
              complete
              submitLabel="Finish setup"
              onSaved={() => {
                router.push("/dashboard");
                router.refresh();
              }}
            />
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
