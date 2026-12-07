import { ShieldCheck } from "lucide-react";
import { SourceLink } from "@/components/common/source-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { generatorLabel } from "@/lib/email/labels";
import type { EmailFact } from "@/lib/email/types";
import { cn } from "@/lib/utils";

const KIND_LABEL: Record<EmailFact["kind"], string> = {
  user: "You",
  founder: "Founder",
  company: "Company",
  match: "Common ground",
};

const VISIBLE = 4;

function FactList({ facts, className }: { facts: EmailFact[]; className?: string }) {
  return (
    <ul className={cn("space-y-2", className)}>
      {facts.map((f) => (
        <li key={f.id} className="text-xs">
          <div className="text-muted-foreground">
            <span className="font-medium text-foreground">{KIND_LABEL[f.kind]}</span> · {f.label}
          </div>
          <div className="wrap-break-word">{f.text}</div>
          {f.source_url ? <SourceLink href={f.source_url} /> : null}
        </li>
      ))}
    </ul>
  );
}

/** Lists the facts a generated draft was built from, so the user can check every claim. */
export function FactsPanel({
  origin,
  edited,
}: {
  origin: { generator: string; facts: EmailFact[]; source: "ai" | "template" } | null;
  edited: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="size-4" aria-hidden /> Facts used
        </CardTitle>
        <CardDescription>
          {origin
            ? `Source: ${generatorLabel(edited ? `${origin.generator}+edited` : origin.generator)}.${edited ? " Your edits aren't fact-checked; make sure they're true." : ""}`
            : "Generate a draft to see which facts it uses. Text you write yourself isn't fact-checked."}
        </CardDescription>
      </CardHeader>
      {origin ? (
        <CardContent>
          {origin.facts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No facts were recorded for this version.</p>
          ) : (
            <>
              <FactList facts={origin.facts.slice(0, VISIBLE)} />
              {origin.facts.length > VISIBLE ? (
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs text-muted-foreground select-none hover:text-foreground">
                    Show {origin.facts.length - VISIBLE} more
                  </summary>
                  <FactList facts={origin.facts.slice(VISIBLE)} className="mt-2" />
                </details>
              ) : null}
            </>
          )}
        </CardContent>
      ) : null}
    </Card>
  );
}
