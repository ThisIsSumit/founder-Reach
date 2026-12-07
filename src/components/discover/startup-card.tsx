import Link from "next/link";
import { MapPin, Users } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { RecordBadge } from "@/components/common/record-badge";
import { ShortlistButton } from "@/components/discover/shortlist-button";
import { stageLabel } from "@/lib/constants";
import { initials } from "@/lib/text";
import type { StartupWithFounders } from "@/lib/data/catalog";
import type { MatchResult } from "@/lib/matching";
import { MatchScore } from "@/components/match/match-score";
import { MatchReasons } from "@/components/match/match-reasons";

export function StartupCard({
  startup,
  pipelineFounderIds,
  match,
}: {
  startup: StartupWithFounders;
  pipelineFounderIds: Set<string>;
  /** Best match for this startup; omitted when the user's profile has nothing to compare. */
  match?: MatchResult;
}) {
  return (
    <Card className="gap-3">
      <CardHeader className="gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link href={`/discover/${startup.slug}`} className="text-base font-semibold hover:underline">
              {startup.name}
            </Link>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span>{startup.industry}</span>
              <span aria-hidden>·</span>
              <span>{stageLabel(startup.stage)}</span>
              {startup.hq_city ? (
                <>
                  <span aria-hidden>·</span>
                  <span className="inline-flex items-center gap-0.5">
                    <MapPin className="size-3" aria-hidden />
                    {startup.hq_city}
                  </span>
                </>
              ) : null}
              {startup.size_band ? (
                <>
                  <span aria-hidden>·</span>
                  <span className="inline-flex items-center gap-0.5">
                    <Users className="size-3" aria-hidden />
                    {startup.size_band}
                  </span>
                </>
              ) : null}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            {match ? <MatchScore result={match} /> : null}
            <RecordBadge type={startup.record_type} />
          </div>
        </div>
        <p className="line-clamp-2 text-sm text-muted-foreground">{startup.description}</p>
        {match ? <MatchReasons result={match} /> : null}
        {startup.tags.length ? (
          <div className="flex flex-wrap gap-1">
            {startup.tags.slice(0, 5).map((t) => (
              <Badge key={t} variant="secondary" className="font-normal">
                {t}
              </Badge>
            ))}
          </div>
        ) : null}
      </CardHeader>
      <CardContent>
        {startup.founders.length === 0 ? (
          <p className="text-xs text-muted-foreground">No founder profiles researched yet.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {startup.founders.map((f) => (
              <li key={f.id} className="flex items-center gap-3 px-3 py-2">
                <Avatar className="size-8">
                  <AvatarFallback className="text-xs">{initials(f.full_name)}</AvatarFallback>
                </Avatar>
                <Link href={`/founders/${f.id}`} className="min-w-0 flex-1 hover:underline">
                  <div className="truncate text-sm font-medium">{f.full_name}</div>
                  <div className="truncate text-xs text-muted-foreground">{f.designation}</div>
                </Link>
                <ShortlistButton founderId={f.id} inPipeline={pipelineFounderIds.has(f.id)} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
