import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock } from "lucide-react";
import { getFounder } from "@/lib/data/catalog";
import { getActivityForOutreach, getDraftsForOutreach, getOutreachForFounder, getTestSends } from "@/lib/data/outreach";
import { getMatchBook } from "@/lib/data/matches";
import { requireProfile } from "@/lib/auth";
import { aiProcessorLabel, getAIProvider } from "@/lib/ai";
import { getMailer, mailerUnavailableReason } from "@/lib/mail";
import { serverEnv } from "@/lib/server-env";
import { MatchScore } from "@/components/match/match-score";
import { MatchReasons } from "@/components/match/match-reasons";
import { PageHeader } from "@/components/common/page-header";
import { RecordBadge } from "@/components/common/record-badge";
import { StatusBadge } from "@/components/common/status-badge";
import { Notice } from "@/components/common/notice";
import { Composer } from "@/components/email/composer";
import { ActivityTimeline } from "@/components/outreach/activity-timeline";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { FounderWithStartup } from "@/lib/types";

export const metadata: Metadata = { title: "Compose email" };

function recipientLine(f: FounderWithStartup): string {
  if (f.public_email && f.email_status === "verified_public") return `${f.public_email} (published by the founder)`;
  if (f.public_email) return `${f.public_email} (not verified: confirm before using)`;
  return "No public email on record. FoundrReach never guesses addresses; find the right one yourself before sending.";
}

export default async function ComposePage({ params }: PageProps<"/compose/[founderId]">) {
  const { founderId } = await params;
  const founder = await getFounder(founderId);
  if (!founder) notFound();
  // getMatchBook also saves the snapshot that saveDraft attaches to each draft version.
  const [outreach, book, { profile }, provider] = await Promise.all([
    getOutreachForFounder(founder.id),
    getMatchBook(),
    requireProfile(),
    getAIProvider(),
  ]);
  const [drafts, events] = outreach ? await Promise.all([getDraftsForOutreach(outreach.id), getActivityForOutreach(outreach.id)]) : [[], []];
  const testSends = await getTestSends(drafts.map((d) => d.id));
  const match = book.profileEmpty ? undefined : book.byFounder.get(founder.id);

  const mailer = getMailer();
  const canRecord = Boolean(serverEnv.SUPABASE_SERVICE_ROLE_KEY);
  const testSend = {
    available: Boolean(mailer) && canRecord,
    reason: !mailer ? mailerUnavailableReason() : canRecord ? null : "Test sending needs SUPABASE_SERVICE_ROLE_KEY on the server.",
    providerLabel: mailer?.label ?? null,
    inboxUrl: mailer?.inboxUrl ?? null,
  };
  const ai = {
    label: provider ? `${provider.name === "gemini" ? "Gemini" : "Ollama"} (${provider.model})` : null,
    processor: provider ? aiProcessorLabel() : null,
  };

  return (
    <div className="space-y-5">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href={`/founders/${founder.id}`}>
          <ArrowLeft /> {founder.full_name}
        </Link>
      </Button>
      <PageHeader
        title={`Email to ${founder.full_name}`}
        eyebrow={<RecordBadge type={founder.record_type} />}
        description={`${founder.designation} at ${founder.startup.name}`}
        actions={outreach ? <StatusBadge status={outreach.status} /> : null}
      />
      <Notice>
        FoundrReach never emails founders. Generate or write a draft, test it by sending a copy to yourself, then send it from your own mail
        client and record that in the pipeline.
      </Notice>
      {founder.record_type === "sample" ? (
        <Notice tone="sample">This is a fictional sample founder. Use it to try the workflow; there is no one to email.</Notice>
      ) : null}
      {match ? (
        <section aria-labelledby="common-ground" className="space-y-2 rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="common-ground" className="text-sm font-medium">
              Common ground you can mention
            </h2>
            <MatchScore result={match} />
          </div>
          <MatchReasons result={match} max={3} />
          <p className="text-xs text-muted-foreground">
            Only mention what is true for you. Evidence for each point is on{" "}
            <Link href={`/founders/${founder.id}`} className="underline underline-offset-2">
              {founder.full_name}&apos;s page
            </Link>
            .
          </p>
        </section>
      ) : null}
      <Composer
        key={founder.id}
        founderId={founder.id}
        founderFirstName={founder.full_name.split(" ")[0]}
        outreachId={outreach?.id ?? null}
        status={outreach?.status ?? null}
        recipientLine={recipientLine(founder)}
        senderName={profile.full_name || "You"}
        drafts={drafts}
        testSends={testSends}
        ai={ai}
        testSend={testSend}
        sidebar={
          <Card id="activity">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="size-4" aria-hidden /> Activity
              </CardTitle>
              <CardDescription>Everything that happened with {founder.full_name.split(" ")[0]}, newest first.</CardDescription>
            </CardHeader>
            <CardContent>
              <ActivityTimeline events={events} />
            </CardContent>
          </Card>
        }
      />
    </div>
  );
}
