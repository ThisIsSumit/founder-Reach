import { Check } from "lucide-react";
import { MatchScore } from "@/components/match/match-score";
import type { ShowcaseFounder } from "@/lib/showcase/case";
import { cn } from "@/lib/utils";

/** A founder as the Discover page lists them: identity, company, score and the strongest evidence-backed reasons. */
export function FounderCard({
  founder,
  reasons = 2,
  className,
  compact = false,
}: {
  founder: ShowcaseFounder;
  reasons?: number;
  className?: string;
  compact?: boolean;
}) {
  return (
    <article className={cn("lp-card", compact && "lp-card--compact", className)}>
      <header className="lp-card__head">
        <div className="lp-card__avatar" aria-hidden>
          {founder.name
            .split(" ")
            .map((w) => w[0])
            .slice(0, 2)
            .join("")}
        </div>
        <div className="min-w-0">
          <h3 className="lp-card__name">{founder.name}</h3>
          <p className="lp-card__role">
            {founder.designation}, {founder.company}
          </p>
        </div>
        <MatchScore result={founder} className="ml-auto" />
      </header>
      <p className="lp-card__meta">
        {founder.industry}
        {founder.city ? ` · ${founder.city}` : ""}
      </p>
      {!compact && founder.reasons.length > 0 ? (
        <ul className="lp-card__reasons">
          {founder.reasons.slice(0, reasons).map((r) => (
            <li key={r}>
              <Check aria-hidden className="lp-card__tick" />
              <span>{r}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}
