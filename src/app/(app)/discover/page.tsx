import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { discoverFiltersSchema, listStartups } from "@/lib/data/catalog";
import { listOutreach } from "@/lib/data/outreach";
import { getMatchBook } from "@/lib/data/matches";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { Notice } from "@/components/common/notice";
import { FilterBar } from "@/components/discover/filter-bar";
import { StartupCard } from "@/components/discover/startup-card";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Discover startups" };

export default async function DiscoverPage({ searchParams }: PageProps<"/discover">) {
  const raw = await searchParams;
  const filters = discoverFiltersSchema.parse({
    q: typeof raw.q === "string" ? raw.q : undefined,
    industry: typeof raw.industry === "string" ? raw.industry : undefined,
    stage: typeof raw.stage === "string" ? raw.stage : undefined,
    city: typeof raw.city === "string" ? raw.city : undefined,
    size: typeof raw.size === "string" ? raw.size : undefined,
    samples: typeof raw.samples === "string" ? raw.samples : undefined,
    sort: typeof raw.sort === "string" ? raw.sort : undefined,
  });
  const toggleSamples = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) if (v && k !== "samples") toggleSamples.set(k, v);
  if (!filters.samples) toggleSamples.set("samples", "1");
  const toggleHref = `/discover${toggleSamples.size ? `?${toggleSamples}` : ""}`;

  const [listed, outreach, book] = await Promise.all([listStartups(filters), listOutreach(), getMatchBook()]);
  const defaultSort = book.profileEmpty ? "name" : "match";
  const sort = filters.sort ?? defaultSort;
  const scoreOf = (id: string) => book.best(id)?.score ?? 0;
  const startups = sort === "match" ? [...listed].sort((a, b) => scoreOf(b.id) - scoreOf(a.id) || a.name.localeCompare(b.name)) : listed;
  const pipelineFounderIds = new Set(outreach.map((o) => o.founder_id));
  const sampleCount = startups.filter((s) => s.record_type === "sample").length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Discover startups"
        description="Browse Indian startups and their founders. Every founder record links to the public source it came from."
      />
      <Suspense fallback={<Skeleton className="h-24 w-full" />}>
        <FilterBar defaultSort={defaultSort} />
      </Suspense>

      {book.profileEmpty ? (
        <Notice>
          Match scores appear once your profile has skills, experience, interests or preferences.{" "}
          <Link href="/profile" className="font-medium underline underline-offset-2">
            Complete your profile
          </Link>
        </Notice>
      ) : null}

      {filters.samples ? (
        <Notice tone="sample">
          Showing {sampleCount} fictional sample record{sampleCount === 1 ? "" : "s"} used by the demo account, labelled “Sample”.{" "}
          <Link href={toggleHref} className="font-medium underline underline-offset-2">
            Hide sample records
          </Link>
        </Notice>
      ) : null}

      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-muted-foreground">
        <p aria-live="polite">
          {startups.length} startup{startups.length === 1 ? "" : "s"}
          {filters.samples ? "" : " · researched from public sources"}
        </p>
        {filters.samples ? null : (
          <Link href={toggleHref} className="text-xs underline underline-offset-2 hover:text-foreground">
            Include fictional sample records
          </Link>
        )}
      </div>

      {startups.length === 0 ? (
        <EmptyState icon={SearchX} title="No startups match these filters" description="Try removing a filter or searching for a broader term." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {startups.map((s) => (
            <StartupCard
              key={s.id}
              startup={s}
              pipelineFounderIds={pipelineFounderIds}
              match={book.profileEmpty ? undefined : book.best(s.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
