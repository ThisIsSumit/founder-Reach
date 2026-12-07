import { Check } from "lucide-react";
import type { MatchResult } from "@/lib/matching";
import { cn } from "@/lib/utils";

/** Short reason list for cards. Shows nothing rather than a vague claim when there are no evidence-backed reasons. */
export function MatchReasons({ result, max = 2, className }: { result: MatchResult; max?: number; className?: string }) {
  if (result.reasons.length === 0) {
    return <p className={cn("text-xs text-muted-foreground", className)}>No overlap found with your profile in its public sources.</p>;
  }
  return (
    <ul className={cn("space-y-1", className)}>
      {result.reasons.slice(0, max).map((r) => (
        <li key={r.text} className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <Check className="mt-0.5 size-3 shrink-0 text-primary" aria-hidden />
          <span>{r.text}</span>
        </li>
      ))}
    </ul>
  );
}
