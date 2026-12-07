import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, Calendar, CircleDollarSign, Globe, MapPin, Sparkles, Users } from "lucide-react";
import { getStartupBySlug } from "@/lib/data/catalog";
import { listOutreach } from "@/lib/data/outreach";
import { getMatchBook } from "@/lib/data/matches";
import { MatchBreakdown } from "@/components/match/match-breakdown";
import { MatchScore } from "@/components/match/match-score";
import { PageHeader } from "@/components/common/page-header";
import { RecordBadge } from "@/components/common/record-badge";
import { SourceLink } from "@/components/common/source-link";
import { Notice } from "@/components/common/notice";
import { EvidenceList } from "@/components/common/evidence-list";
import { ShortlistButton } from "@/components/discover/shortlist-button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { stageLabel } from "@/lib/constants";
import { initials } from "@/lib/text";

export async function generateMetadata({ params }: PageProps<"/discover/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const startup = await getStartupBySlug(slug);
  return { title: startup?.name ?? "Startup not found" };
}

export default async function StartupPage({ params }: PageProps<"/discover/[slug]">) {
  const { slug } = await params;
  const [startup, outreach, book] = await Promise.all([getStartupBySlug(slug), listOutreach(), getMatchBook()]);
  if (!startup) notFound();
  const companyMatch = book.byStartup.get(startup.id);
  const inPipeline = new Set(outreach.map((o) => o.founder_id));

  const facts = [
    { icon: MapPin, label: "Headquarters", value: startup.hq_city },
    { icon: Users, label: "Team size", value: startup.size_band ? `${startup.size_band} people` : null },
    { icon: Calendar, label: "Founded", value: startup.founded_year?.toString() ?? null },
    { icon: CircleDollarSign, label: "Stage", value: startup.stage ? stageLabel(startup.stage) : null },
    { icon: Building2, label: "Legal name", value: startup.legal_name },
  ];

  return (
    <div className="space-y-5">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/discover">
          <ArrowLeft /> All startups
        </Link>
      </Button>

      <PageHeader
        title={startup.name}
        eyebrow={<RecordBadge type={startup.record_type} />}
        description={`${startup.industry} · ${stageLabel(startup.stage)}`}
        actions={
          startup.website ? (
            <Button asChild variant="outline">
              <a href={startup.website} target="_blank" rel="noopener noreferrer nofollow">
                <Globe /> Website
              </a>
            </Button>
          ) : null
        }
      />

      {startup.record_type === "sample" ? (
        <Notice tone="sample">This is a fictional sample company. Its founders, website and email addresses are not real.</Notice>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>About</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed">{startup.description}</p>
            {startup.tags.length ? (
              <div className="flex flex-wrap gap-1">
                {startup.tags.map((t) => (
                  <Badge key={t} variant="secondary" className="font-normal">
                    {t}
                  </Badge>
                ))}
              </div>
            ) : null}
            <div className="text-xs text-muted-foreground">
              Source: <SourceLink href={startup.source_url} />
              {startup.last_verified_at ? <span> · last checked {startup.last_verified_at}</span> : null}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Company facts</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-3">
              {facts.map((f) => (
                <div key={f.label} className="flex items-center gap-3 text-sm">
                  <f.icon className="size-4 text-muted-foreground" aria-hidden />
                  <dt className="text-muted-foreground">{f.label}</dt>
                  <dd className="ml-auto text-right font-medium">
                    {f.value ?? <span className="font-normal text-muted-foreground">Unknown</span>}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-xs text-muted-foreground">“Unknown” means no public source we checked confirms it.</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" aria-hidden /> How {startup.name} matches you
          </CardTitle>
          <CardDescription>
            Company-level score from your profile and {startup.name}&apos;s public sources. Founder pages can add shared background
            with that founder.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {companyMatch ? <MatchBreakdown result={companyMatch} subject={startup.name} /> : null}
        </CardContent>
      </Card>

      {startup.evidence.length ? (
        <Card>
          <CardHeader>
            <CardTitle>Sources &amp; evidence</CardTitle>
            <CardDescription>Every fact on this page, with the quote that supports it.</CardDescription>
          </CardHeader>
          <CardContent>
            <EvidenceList items={startup.evidence} />
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Founders</CardTitle>
        </CardHeader>
        <CardContent>
          {startup.founders.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No founder profiles researched yet. Founder names mentioned in the sources are listed under Sources &amp; evidence.
            </p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {startup.founders.map((f) => (
                <li key={f.id} className="flex items-start gap-3 rounded-lg border p-3">
                  <Avatar className="size-10">
                    <AvatarFallback>{initials(f.full_name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link href={`/founders/${f.id}`} className="font-medium hover:underline">
                        {f.full_name}
                      </Link>
                      {!book.profileEmpty && book.byFounder.get(f.id) ? <MatchScore result={book.byFounder.get(f.id)!} /> : null}
                    </div>
                    <p className="text-xs text-muted-foreground">{f.designation}</p>
                    {f.bio ? <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{f.bio}</p> : null}
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Button asChild size="sm">
                        <Link href={`/founders/${f.id}`}>View profile</Link>
                      </Button>
                      <ShortlistButton founderId={f.id} inPipeline={inPipeline.has(f.id)} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
