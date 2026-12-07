import { Briefcase, Building2, Calendar, CircleDollarSign, GraduationCap, Info, MapPin, Rocket, Users, type LucideIcon } from "lucide-react";
import { SourceLink } from "@/components/common/source-link";
import type { CatalogEvidence } from "@/lib/types";

const ICONS: Record<string, LucideIcon> = {
  what_it_does: Building2,
  founded_year: Calendar,
  headquarters: MapPin,
  founders: Users,
  listing_status: CircleDollarSign,
  funding_stage: CircleDollarSign,
  employees: Users,
  legal_name: Building2,
  designation: Briefcase,
  founded: Rocket,
  education: GraduationCap,
  prior_work: Briefcase,
};

/** Hidden from the list: facts that only confirm the website link. */
const HIDDEN = new Set(["website"]);

/** Claims about a record, each with its verbatim quote and a link to the page it was checked on. */
export function EvidenceList({ items }: Readonly<{ items: CatalogEvidence[] }>) {
  const shown = items.filter((e) => !HIDDEN.has(e.field));
  if (shown.length === 0) return <p className="text-sm text-muted-foreground">No sourced facts on record.</p>;
  const checked = shown.map((e) => e.checked_at).sort().at(-1);
  return (
    <div className="space-y-3">
      <ul className="space-y-3">
        {shown.map((e, i) => {
          const Icon = ICONS[e.field] ?? Info;
          return (
            <li key={`${e.field}-${i}`} className="flex items-start gap-2.5">
              <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0 space-y-1">
                <p className="text-sm">{e.claim}</p>
                <blockquote className="border-l-2 pl-2 text-xs text-muted-foreground italic">“{e.excerpt}”</blockquote>
                <SourceLink href={e.source_url} />
              </div>
            </li>
          );
        })}
      </ul>
      {checked ? (
        <p className="text-xs text-muted-foreground">
          Each quote was found on its source page when last checked ({checked}). Sources can change; follow the links to confirm.
        </p>
      ) : null}
    </div>
  );
}
