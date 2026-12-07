import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Building2, CalendarClock, FileText, MailCheck, MessageSquareReply, Star } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { getDashboardStats } from "@/lib/data/dashboard";
import { listStartups } from "@/lib/data/catalog";
import { getMatchBook } from "@/lib/data/matches";
import { MatchScore } from "@/components/match/match-score";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { EmptyState } from "@/components/common/empty-state";
import { RecordBadge } from "@/components/common/record-badge";
import { PipelineChart } from "@/components/analytics/pipeline-chart";
import { ActivityChart } from "@/components/analytics/activity-chart";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { stageLabel } from "@/lib/constants";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const { profile } = await requireProfile();
  const [stats, startups, book] = await Promise.all([getDashboardStats(), listStartups({}), getMatchBook()]);

  const suggestions = book.profileEmpty
    ? []
    : startups
        .map((s) => ({ s, match: book.best(s.id) }))
        .filter((x): x is { s: typeof x.s; match: NonNullable<typeof x.match> } => Boolean(x.match && x.match.score > 0))
        .sort((a, b) => b.match.score - a.match.score || a.s.name.localeCompare(b.s.name))
        .slice(0, 5);
  const firstName = profile.full_name?.split(" ")[0];
  const totalInPipeline = stats.pipeline.reduce((n, p) => n + p.count, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={firstName ? `Welcome back, ${firstName}` : "Welcome to FoundrReach"}
        description="Your outreach at a glance. Every number below is counted from your own saved activity."
        actions={
          <Button asChild>
            <Link href="/discover">
              Discover startups <ArrowRight />
            </Link>
          </Button>
        }
      />

      <section aria-label="Key metrics" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatCard label="Startups saved" value={stats.discovered} icon={Building2} hint="Companies in your pipeline" />
        <StatCard label="Founders shortlisted" value={stats.shortlisted} icon={Star} hint="Shortlisted or further" />
        <StatCard label="Drafts written" value={stats.drafts} icon={FileText} hint="All saved versions" />
        <StatCard label="Emails tested" value={stats.emailsTested} icon={MailCheck} hint="Test sends to yourself" />
        <StatCard label="Responses logged" value={stats.responses} icon={MessageSquareReply} hint="Marked as replied" />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Outreach pipeline</CardTitle>
            <CardDescription>Founders by current status</CardDescription>
            <CardAction>
              <Button asChild variant="ghost" size="sm">
                <Link href="/pipeline">Open</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            {totalInPipeline === 0 ? (
              <EmptyState
                icon={Star}
                title="No founders in your pipeline yet"
                description="Shortlist founders from Discover to start tracking outreach."
                className="border-0 py-8"
              />
            ) : (
              <PipelineChart data={stats.pipeline} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Activity</CardTitle>
            <CardDescription>Pipeline actions in the last 14 days</CardDescription>
          </CardHeader>
          <CardContent>
            <ActivityChart data={stats.activity} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Top matches</CardTitle>
            <CardDescription>Ranked by your match score. Open one to see why it fits.</CardDescription>
            <CardAction>
              <Button asChild variant="ghost" size="sm">
                <Link href="/matches">All matches</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="space-y-3">
            {suggestions.length === 0 ? (
              <EmptyState
                icon={Building2}
                title={book.profileEmpty ? "Add to your profile to see matches" : "No overlap found yet"}
                description={
                  book.profileEmpty
                    ? "Scores are computed from your skills, experience, interests and preferences."
                    : "None of the researched startups overlap with your profile yet. Adding skills or interests may help."
                }
                action={
                  <Button asChild size="sm" variant="outline">
                    <Link href="/profile">Update profile</Link>
                  </Button>
                }
                className="py-8"
              />
            ) : (
              <ul className="divide-y rounded-lg border">
                {suggestions.map(({ s, match }) => (
                  <li key={s.id}>
                    <Link
                      href={match.founder_id ? `/founders/${match.founder_id}` : `/discover/${s.slug}`}
                      className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-muted/60"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium">{s.name}</span>
                          <RecordBadge type={s.record_type} />
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                          {match.reasons[0]?.text ?? `${s.industry} · ${stageLabel(s.stage)}`}
                        </p>
                      </div>
                      <MatchScore result={match} />
                      <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Follow-ups due</CardTitle>
            <CardDescription>Today or overdue</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.followUpsDue.length === 0 ? (
              <EmptyState icon={CalendarClock} title="Nothing due" description="Set follow-up dates in the pipeline." className="border-0 py-6" />
            ) : (
              <ul className="space-y-2">
                {stats.followUpsDue.map((f) => (
                  <li key={f.id}>
                    <Link href={`/founders/${f.founderId}`} className="block rounded-lg border px-3 py-2 hover:bg-muted/60">
                      <div className="text-sm font-medium">{f.founderName}</div>
                      <div className="text-xs text-muted-foreground">
                        {f.company} · due {f.followUpAt}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
