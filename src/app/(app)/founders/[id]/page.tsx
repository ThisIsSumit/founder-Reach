import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Briefcase, Globe, GraduationCap, Link2, PenLine, Search, Sparkles } from "lucide-react";
import { getFounder } from "@/lib/data/catalog";
import { getOutreachForFounder } from "@/lib/data/outreach";
import { getMatchBook } from "@/lib/data/matches";
import { PageHeader } from "@/components/common/page-header";
import { RecordBadge } from "@/components/common/record-badge";
import { SourceLink } from "@/components/common/source-link";
import { StatusBadge } from "@/components/common/status-badge";
import { Notice } from "@/components/common/notice";
import { EmailProvenance } from "@/components/founder/email-provenance";
import { EvidenceList } from "@/components/common/evidence-list";
import { ShortlistButton } from "@/components/discover/shortlist-button";
import { MatchBreakdown } from "@/components/match/match-breakdown";
import { MatchScore } from "@/components/match/match-score";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { stageLabel } from "@/lib/constants";
import { initials } from "@/lib/text";

export async function generateMetadata({ params }: PageProps<"/founders/[id]">): Promise<Metadata> {
  const { id } = await params;
  const founder = await getFounder(id);
  return { title: founder?.full_name ?? "Founder not found" };
}

export default async function FounderPage({ params }: PageProps<"/founders/[id]">) {
  const { id } = await params;
  const founder = await getFounder(id);
  if (!founder) notFound();
  const [outreach, book] = await Promise.all([getOutreachForFounder(founder.id), getMatchBook()]);
  const match = book.byFounder.get(founder.id);
  const s = founder.startup;

  return (
    <div className="space-y-5">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href={`/discover/${s.slug}`}>
          <ArrowLeft /> {s.name}
        </Link>
      </Button>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <Avatar className="size-14">
          <AvatarFallback className="text-base">{initials(founder.full_name)}</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <PageHeader
            title={founder.full_name}
            eyebrow={<RecordBadge type={founder.record_type} />}
            description={
              <>
                {founder.designation} at{" "}
                <Link href={`/discover/${s.slug}`} className="font-medium text-foreground hover:underline">
                  {s.name}
                </Link>
              </>
            }
            actions={
              <>
                {match && !book.profileEmpty ? <MatchScore result={match} /> : null}
                {outreach ? <StatusBadge status={outreach.status} /> : null}
                <ShortlistButton founderId={founder.id} inPipeline={Boolean(outreach)} size="default" />
                <Button asChild>
                  <Link href={`/compose/${founder.id}`}>
                    <PenLine /> Write email
                  </Link>
                </Button>
              </>
            }
          />
        </div>
      </div>

      {founder.record_type === "sample" ? (
        <Notice tone="sample">Fictional sample founder for demonstration. This person does not exist.</Notice>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="size-4 text-primary" aria-hidden /> How {founder.full_name.split(" ")[0]} matches you
              </CardTitle>
              <CardDescription>Weighted score from your profile and this founder&apos;s public sources, with the evidence behind it.</CardDescription>
            </CardHeader>
            <CardContent>
              {match ? (
                <MatchBreakdown result={match} subject={founder.full_name} />
              ) : (
                <Notice>No match could be computed for this founder.</Notice>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{founder.evidence.length ? "What public sources say" : "Background"}</CardTitle>
              {founder.evidence.length ? (
                <CardDescription>Only facts with a quote we could re-find on the source page are shown.</CardDescription>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-4">
              {founder.evidence.length ? (
                <EvidenceList items={founder.evidence} />
              ) : founder.bio ? (
                <p className="text-sm leading-relaxed">{founder.bio}</p>
              ) : null}
              {founder.evidence.length ? null : founder.background.length ? (
                <ul className="space-y-2">
                  {founder.background.map((b, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      {b.type === "education" ? (
                        <GraduationCap className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
                      ) : (
                        <Briefcase className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
                      )}
                      <div>
                        <span className="font-medium">{b.title}</span>
                        {b.org ? <span className="text-muted-foreground"> · {b.org}</span> : null}
                        {b.source_url ? (
                          <div>
                            <SourceLink href={b.source_url} />
                          </div>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No sourced career history on record.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Interests</CardTitle>
              <CardDescription>Technical and business topics from public sources.</CardDescription>
            </CardHeader>
            <CardContent>
              {founder.interests.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {founder.interests.map((t) => (
                    <Badge key={t} variant="secondary" className="font-normal">
                      {t}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No sourced interests on record.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Contact &amp; provenance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <EmailProvenance founder={founder} />
              <div className="space-y-2">
                {founder.linkedin_url ? (
                  <ProfileLink href={founder.linkedin_url} icon={Link2} label="LinkedIn profile" foundOn={founder.linkedin_source_url} />
                ) : founder.record_type !== "sample" ? (
                  <a
                    href={`https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${founder.full_name} ${s.name}`)}`}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="flex items-center gap-2 text-sm hover:underline"
                  >
                    <Search className="size-4 text-muted-foreground" aria-hidden /> Search LinkedIn
                    <span className="text-xs text-muted-foreground">(no verified profile link)</span>
                  </a>
                ) : null}
                {founder.website_url ? (
                  <ProfileLink href={founder.website_url} icon={Globe} label="Personal website" foundOn={founder.website_source_url} />
                ) : null}
              </div>
              <div>
                <div className="mb-1 text-xs font-medium text-muted-foreground">Sources</div>
                <ul className="space-y-1">
                  {founder.source_urls.map((u) => (
                    <li key={u}>
                      <SourceLink href={u} />
                    </li>
                  ))}
                </ul>
                {founder.last_verified_at ? (
                  <p className="mt-2 text-xs text-muted-foreground">Last checked {founder.last_verified_at}</p>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{s.name}</CardTitle>
              <CardDescription>
                {s.industry} · {stageLabel(s.stage)} · {s.hq_city ?? "Location unknown"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">{s.description}</p>
              <Button asChild variant="outline" size="sm">
                <Link href={`/discover/${s.slug}`}>Company details</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ProfileLink({
  href,
  icon: Icon,
  label,
  foundOn,
}: Readonly<{ href: string; icon: typeof Link2; label: string; foundOn: string | null }>) {
  return (
    <div className="text-sm">
      <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-2 hover:underline">
        <Icon className="size-4 text-muted-foreground" aria-hidden /> {label}
      </a>
      {foundOn ? (
        <div className="pl-6">
          <SourceLink href={foundOn} label={`Linked from ${foundOn.replace(/^https?:\/\/(www\.)?/, "")}`} />
        </div>
      ) : null}
    </div>
  );
}
