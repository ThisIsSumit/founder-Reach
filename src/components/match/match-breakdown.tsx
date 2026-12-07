import Link from "next/link";
import { CircleHelp, Info } from "lucide-react";
import { SourceLink } from "@/components/common/source-link";
import { Notice } from "@/components/common/notice";
import { CONFIDENCE_LABEL, scoreTier } from "@/components/match/match-score";
import { profileIsEmpty, type ComponentResult, type MatchResult } from "@/lib/matching";
import { cn } from "@/lib/utils";

const STATUS_NOTE: Record<ComponentResult["status"], string | null> = {
  scored: null,
  no_user_data: "Nothing in your profile to compare",
  no_company_data: "Not covered by public sources",
};

const pct = (w: number) => `${Math.round(w * 100)}%`;
const pts = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** Full, explainable breakdown of one match. Server component; evidence expands with native <details>. */
export function MatchBreakdown({ result, subject }: { result: MatchResult; subject: string }) {
  if (profileIsEmpty(result)) {
    return (
      <Notice>
        Your profile has nothing to compare yet, so no score is shown. Add skills, experience, interests or preferences on{" "}
        <Link href="/profile" className="font-medium underline underline-offset-2">
          your profile
        </Link>{" "}
        to see how {subject} matches you.
      </Notice>
    );
  }
  const tier = scoreTier(result.score);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div>
          <div className="flex items-baseline gap-1">
            <span
              className={cn("text-4xl font-semibold tracking-tight tabular-nums", tier === "strong" ? "text-primary" : "text-foreground")}
            >
              {result.score}
            </span>
            <span className="text-sm text-muted-foreground">/ 100</span>
          </div>
          <div className="text-xs text-muted-foreground">Match score</div>
        </div>
        <div className="max-w-md text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{CONFIDENCE_LABEL[result.confidence]}.</span> Both sides had data for{" "}
          {pct(result.coverage)} of the scoring weight. Factors without data score 0; they are never assumed to match.
        </div>
      </div>

      <section aria-labelledby="why-heading" className="space-y-3">
        <h3 id="why-heading" className="text-sm font-medium">
          Why {subject} matches you
        </h3>
        {result.reasons.length === 0 ? (
          <p className="text-sm text-muted-foreground">We found no overlap between your profile and {subject}&apos;s public sources.</p>
        ) : (
          <ol className="space-y-3">
            {result.reasons.map((r, i) => (
              <li key={r.text} className="flex gap-3">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm">{r.text}</p>
                  <EvidenceLine you={r.evidence.you} them={r.evidence.them} source={r.evidence.source_url} />
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="breakdown-heading" className="space-y-3">
        <h3 id="breakdown-heading" className="text-sm font-medium">
          Score breakdown
        </h3>
        <ul className="divide-y rounded-lg border">
          {result.components.map((c) => (
            <li key={c.key} className="space-y-2 p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <div className="text-sm font-medium">
                  {c.label} <span className="font-normal text-muted-foreground">· weight {pct(c.weight)}</span>
                </div>
                <div className="text-xs text-muted-foreground tabular-nums">
                  <span className="font-medium text-foreground">{c.score}</span>/100 → +{pts(c.contribution)} pts
                </div>
              </div>
              <div
                className="h-1.5 overflow-hidden rounded-full bg-muted"
                role="meter"
                aria-label={`${c.label} score`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={c.score}
              >
                <div className="h-full rounded-full bg-primary" style={{ width: `${c.score}%` }} />
              </div>
              <p className="text-xs text-muted-foreground">
                {STATUS_NOTE[c.status] ? <span className="font-medium">{STATUS_NOTE[c.status]}. </span> : null}
                {c.summary}
              </p>
              {c.evidence.length ? (
                <details className="group text-xs">
                  <summary className="cursor-pointer text-muted-foreground select-none hover:text-foreground">
                    Evidence ({c.evidence.length})
                  </summary>
                  <ul className="mt-2 space-y-2">
                    {c.evidence.map((e) => (
                      <li key={`${e.you}|${e.them}`}>
                        <EvidenceLine you={e.you} them={e.them} source={e.source_url} />
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </li>
          ))}
        </ul>
        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <CircleHelp className="mt-0.5 size-3 shrink-0" aria-hidden />
          <span>
            Score = {result.components.map((c) => `${c.weight} × ${c.score}`).join(" + ")} = {result.score}. Deterministic (algorithm v
            {result.algorithm_version}): the same profile and public data always give the same score.
          </span>
        </p>
      </section>

      {result.missing.length ? (
        <section aria-labelledby="missing-heading" className="space-y-2">
          <h3 id="missing-heading" className="text-sm font-medium">
            Unknown, so not counted
          </h3>
          <ul className="space-y-1">
            {result.missing.map((m) => (
              <li key={m} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                <Info className="mt-0.5 size-3 shrink-0" aria-hidden />
                <span>{m}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function EvidenceLine({ you, them, source }: { you: string; them: string; source: string | null }) {
  return (
    <div className="grid gap-1 rounded-md bg-muted/50 px-2.5 py-2 text-xs sm:grid-cols-2 sm:gap-3">
      <div className="min-w-0">
        <span className="text-muted-foreground">You · </span>
        <span className="break-words">{you}</span>
      </div>
      <div className="min-w-0">
        <span className="text-muted-foreground">Them · </span>
        <span className="break-words">{them}</span>
        {source ? (
          <div>
            <SourceLink href={source} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
