import { cn } from "@/lib/utils";
import type { Confidence, MatchResult } from "@/lib/matching";

const CONFIDENCE_LABEL: Record<Confidence, string> = { high: "High confidence", medium: "Medium confidence", low: "Low confidence" };

export function scoreTier(score: number) {
  if (score >= 70) return "strong";
  if (score >= 40) return "moderate";
  return "weak";
}

/** Compact score pill used on cards and lists. */
export function MatchScore({ result, className }: { result: Pick<MatchResult, "score" | "confidence">; className?: string }) {
  const tier = scoreTier(result.score);
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-baseline gap-1 rounded-md border px-2 py-0.5 text-xs font-medium",
        tier === "strong" && "border-primary/30 bg-primary/10 text-primary",
        tier === "moderate" && "border-border bg-secondary text-secondary-foreground",
        tier === "weak" && "border-border bg-muted text-muted-foreground",
        className,
      )}
      title={`Match score ${result.score}/100 · ${CONFIDENCE_LABEL[result.confidence]}`}
    >
      <span className="text-sm font-semibold tabular-nums">{result.score}</span>
      <span>match</span>
      {result.confidence === "low" ? <span className="text-[10px] font-normal opacity-80">· low confidence</span> : null}
      <span className="sr-only">
        {" "}
        out of 100, {CONFIDENCE_LABEL[result.confidence].toLowerCase()}
      </span>
    </span>
  );
}

export { CONFIDENCE_LABEL };
