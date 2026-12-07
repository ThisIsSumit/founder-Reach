import type { Metadata } from "next";
import Link from "next/link";
import { Bot, CircleAlert, CircleCheck, LogOut, Mail, ShieldCheck, UserRound } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { checkAiHealth } from "@/lib/ai/health";
import { getMailer, mailerUnavailableReason } from "@/lib/mail";
import { signOut } from "@/server/actions/auth";
import { PageHeader } from "@/components/common/page-header";
import { ResetDemoButton } from "@/components/settings/reset-demo-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Settings" };

function StatusLine({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  const Icon = ok ? CircleCheck : CircleAlert;
  return (
    <div className="flex items-start gap-2 text-sm">
      <Icon className={`mt-0.5 size-4 shrink-0 ${ok ? "text-success" : "text-warning"}`} aria-hidden />
      <div>{children}</div>
    </div>
  );
}

export default async function SettingsPage() {
  const { user, profile } = await requireProfile();
  const ai = await checkAiHealth();
  const mailer = getMailer();

  return (
    <div className="space-y-5">
      <PageHeader title="Settings" description="Account, AI provider and data controls." />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRound className="size-4" aria-hidden /> Account
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Email</dt>
                <dd className="truncate font-medium">{user.email}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Profile</dt>
                <dd>{profile.onboarding_completed_at ? "Complete" : "Setup not finished"}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link href="/profile">Edit profile</Link>
              </Button>
              <form action={signOut}>
                <Button type="submit" variant="ghost">
                  <LogOut /> Sign out
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bot className="size-4" aria-hidden /> AI provider
            </CardTitle>
            <CardDescription>
              Used only to fill resume sections the rule-based parser could not read; email drafting will use it next. Every AI
              output is validated and checked against your own text, and the app works without it.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {ai.status === "ready" ? (
              <StatusLine ok>
                {ai.provider === "gemini" ? "Google Gemini" : "Ollama"} is ready with <code className="text-xs">{ai.model}</code>.
              </StatusLine>
            ) : ai.status === "missing_key" ? (
              <StatusLine ok={false}>
                Gemini is selected but <code className="text-xs">GEMINI_API_KEY</code> is not set. Rule-based parsing is used.
              </StatusLine>
            ) : ai.status === "error" ? (
              <StatusLine ok={false}>
                Gemini rejected the configuration for <code className="text-xs">{ai.model}</code> ({ai.message}). Rule-based parsing is
                used.
              </StatusLine>
            ) : ai.status === "model_missing" ? (
              <StatusLine ok={false}>
                Ollama is running but <code className="text-xs">{ai.model}</code> is not installed. Run{" "}
                <code className="text-xs">ollama pull {ai.model}</code>.
              </StatusLine>
            ) : ai.status === "unreachable" ? (
              <StatusLine ok={false}>
                {ai.provider === "gemini" ? "Gemini" : "Ollama"} is not reachable at <code className="text-xs">{ai.target}</code>.
                Rule-based parsing is used.
              </StatusLine>
            ) : (
              <StatusLine ok>No-AI mode (AI_PROVIDER=template): deterministic parsing only.</StatusLine>
            )}
            {ai.status !== "template_only" && ai.provider === "gemini" ? (
              <p className="text-xs text-muted-foreground">
                When used, resume text (with email addresses and phone numbers removed) is sent to Google for processing.
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="size-4" aria-hidden /> Email sending
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {mailer ? (
              <StatusLine ok>
                Test-send-to-self is on via {mailer.label}. A test goes only to your own account address, never to a founder.
                {mailer.inboxUrl ? (
                  <>
                    {" "}
                    <a href={mailer.inboxUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                      Open the test inbox
                    </a>
                    .
                  </>
                ) : null}
              </StatusLine>
            ) : (
              <StatusLine ok={false}>{mailerUnavailableReason() ?? "Test sending is not available."}</StatusLine>
            )}
            <p className="text-sm text-muted-foreground">
              FoundrReach never emails founders. You can record a send as “simulated” (demo) or “sent by me” in the pipeline.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-4" aria-hidden /> Data &amp; privacy
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>Your profile, resume, drafts and pipeline are private to your account (enforced by database row-level security).</p>
            <p>
              Your resume PDF is stored in a private bucket. Remove it any time from{" "}
              <Link href="/profile" className="text-foreground underline underline-offset-2">
                My profile → Resume
              </Link>
              .
            </p>
            {profile.is_demo ? (
              <div className="space-y-2 rounded-lg border bg-muted/50 p-3">
                <p className="text-foreground">This is the shared demo account.</p>
                <ResetDemoButton />
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
