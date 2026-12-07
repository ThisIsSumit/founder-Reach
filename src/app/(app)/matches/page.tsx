import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Sparkles, UserRound } from "lucide-react";
import { listStartups } from "@/lib/data/catalog";
import { getMatchBook, getMatchSnapshotInfo } from "@/lib/data/matches";
import { COMPONENT_LABELS, DEFAULT_WEIGHTS, COMPONENT_KEYS, type MatchResult } from "@/lib/matching";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { Notice } from "@/components/common/notice";
import { MatchScore } from "@/components/match/match-score";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { initials } from "@/lib/text";

export const metadata: Metadata = { title: "My matches" };

const dateTime = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default async function MatchesPage() {
  const [book, startups] = await Promise.all([getMatchBook(), listStartups({})]);
  // Read after getMatchBook so the info reflects snapshots saved during this request.
  const snapshot = await getMatchSnapshotInfo();

  const founderRows = startups
    .flatMap((s) => s.founders.map((f) => ({ startup: s, founder: f, match: book.byFounder.get(f.id) })))
    .filter((r): r is typeof r & { match: MatchResult } => Boolean(r.match))
    .sort((a, b) => b.match.score - a.match.score || a.founder.full_name.localeCompare(b.founder.full_name));
  const companyRows = startups
    .filter((s) => s.founders.length === 0)
    .map((s) => ({ startup: s, match: book.byStartup.get(s.id) }))
    .filter((r): r is typeof r & { match: MatchResult } => Boolean(r.match))
    .sort((a, b) => b.match.score - a.match.score || a.startup.name.localeCompare(b.startup.name));

  // Profile gaps: what the engine could not compare because the user's profile is empty there.
  const anyResult = book.byStartup.values().next().value;
  const profileGaps = anyResult
    ? anyResult.components.filter((c) => c.status === "no_user_data").map((c) => ({ label: c.label, summary: c.summary }))
    : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="My matches"
        description="Researched founders and startups ranked by how well they fit your profile. Open any one to see the full breakdown and evidence."
        actions={
          <Button asChild variant="outline">
            <Link href="/profile">
              <UserRound /> Edit profile
            </Link>
          </Button>
        }
      />

      {book.persistError ? (
        <Notice>Scores below are current, but saving them failed ({book.persistError}). They will be saved on your next visit.</Notice>
      ) : null}

      {book.profileEmpty ? (
        <EmptyState
          icon={Sparkles}
          title="Nothing to match yet"
          description="Add skills, experience, interests or preferences to your profile. Scores are computed only from what you provide and what public sources say."
          action={
            <Button asChild>
              <Link href="/profile">Complete your profile</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="min-w-0 space-y-4 lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Founders</CardTitle>
                <CardDescription>{founderRows.length} researched founders, best match first.</CardDescription>
              </CardHeader>
              <CardContent>
                <ol className="divide-y rounded-lg border">
                  {founderRows.map(({ founder, startup, match }, i) => (
                    <li key={founder.id}>
                      <Link href={`/founders/${founder.id}`} className="flex items-start gap-3 px-3 py-3 transition-colors hover:bg-muted/60">
                        <span className="w-5 pt-2 text-right text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                        <Avatar className="size-9">
                          <AvatarFallback className="text-xs">{initials(founder.full_name)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-medium">{founder.full_name}</span>
                            <MatchScore result={match} />
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {founder.designation} · {startup.name} · {startup.industry}
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {match.reasons[0]?.text ?? "No overlap found with your profile in public sources."}
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Startups without researched founders</CardTitle>
                <CardDescription>Company-level scores. Founder profiles for these have not been researched yet.</CardDescription>
              </CardHeader>
              <CardContent>
                <ol className="divide-y rounded-lg border">
                  {companyRows.map(({ startup, match }) => (
                    <li key={startup.id}>
                      <Link href={`/discover/${startup.slug}`} className="flex items-start gap-3 px-3 py-2.5 transition-colors hover:bg-muted/60">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-medium">{startup.name}</span>
                            <MatchScore result={match} />
                          </div>
                          <p className="line-clamp-1 text-xs text-muted-foreground">
                            {match.reasons[0]?.text ?? `${startup.industry} · no overlap found with your profile.`}
                          </p>
                        </div>
                        <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          </div>

          <div className="min-w-0 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>How scores work</CardTitle>
                <CardDescription>Deterministic and explainable. No AI is involved in scoring.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <ul className="space-y-1.5">
                  {COMPONENT_KEYS.map((k) => (
                    <li key={k} className="flex justify-between gap-3">
                      <span className="text-muted-foreground">{COMPONENT_LABELS[k]}</span>
                      <span className="font-medium tabular-nums">{Math.round(DEFAULT_WEIGHTS[k] * 100)}%</span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground">
                  Each factor is scored 0–100 from words that appear in both your profile and the company&apos;s or founder&apos;s
                  public sources. The match score is the weighted sum. Unknown information scores 0 and is listed. It is never
                  assumed to match.
                </p>
                <p className="text-xs text-muted-foreground">
                  {snapshot.count} scores saved
                  {snapshot.lastComputedAt ? `, last recomputed ${dateTime.format(new Date(snapshot.lastComputedAt))}` : ""}
                  {snapshot.algorithmVersion ? ` · algorithm v${snapshot.algorithmVersion}` : ""}. Scores update when your
                  profile or the catalog changes.
                </p>
              </CardContent>
            </Card>

            {profileGaps.length ? (
              <Card>
                <CardHeader>
                  <CardTitle>Improve your matches</CardTitle>
                  <CardDescription>These factors currently score 0 for every company because your profile has nothing to compare.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <ul className="space-y-2 text-sm">
                    {profileGaps.map((g) => (
                      <li key={g.label}>
                        <div className="font-medium">{g.label}</div>
                        <div className="text-xs text-muted-foreground">{g.summary}</div>
                      </li>
                    ))}
                  </ul>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/profile">Update profile</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
