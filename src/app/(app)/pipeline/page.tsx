import Link from "next/link";
import type { Metadata } from "next";
import { KanbanSquare, Search } from "lucide-react";
import { listOutreach } from "@/lib/data/outreach";
import { OUTREACH_STATUSES, type OutreachStatus } from "@/lib/constants";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { PipelineTable } from "@/components/pipeline/pipeline-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Outreach pipeline" };

export default async function PipelinePage({ searchParams }: PageProps<"/pipeline">) {
  const { status: rawStatus, q: rawQ } = await searchParams;
  const status = OUTREACH_STATUSES.find((s) => s.value === rawStatus)?.value as OutreachStatus | undefined;
  const q = typeof rawQ === "string" ? rawQ.trim().slice(0, 80) : "";
  const all = await listOutreach();
  const needle = q.toLowerCase();
  const matchesQuery = (r: (typeof all)[number]) =>
    !needle ||
    [r.founder.full_name, r.founder.startup.name, r.founder.designation, r.notes ?? ""].some((v) => v.toLowerCase().includes(needle));
  const searched = all.filter(matchesQuery);
  const rows = status ? searched.filter((r) => r.status === status) : searched;
  const counts = new Map<string, number>();
  for (const r of searched) counts.set(r.status, (counts.get(r.status) ?? 0) + 1);
  let emptyAction: React.ReactNode = null;
  if (q) {
    emptyAction = (
      <Button asChild variant="outline">
        <Link href={status ? `/pipeline?status=${status}` : "/pipeline"}>Clear search</Link>
      </Button>
    );
  } else if (!status) {
    emptyAction = (
      <Button asChild>
        <Link href="/discover">Discover startups</Link>
      </Button>
    );
  }
  const hrefFor = (st?: string) => {
    const sp = new URLSearchParams();
    if (st) sp.set("status", st);
    if (q) sp.set("q", q);
    const qs = sp.toString();
    return qs ? `/pipeline?${qs}` : "/pipeline";
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Outreach pipeline"
        description="Track every founder from discovery to reply. Sends are always labelled with how they happened."
        actions={
          <Button asChild variant="outline">
            <Link href="/discover">Add founders</Link>
          </Button>
        }
      />

      <form action="/pipeline" method="get" role="search" className="relative max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input name="q" defaultValue={q} placeholder="Search founder, company or notes" aria-label="Search pipeline" className="pl-8" />
        {status ? <input type="hidden" name="status" value={status} /> : null}
      </form>

      <nav aria-label="Filter by status" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
        {[{ value: undefined, label: "All" }, ...OUTREACH_STATUSES].map((s) => {
          const active = s.value === status;
          const count = s.value ? (counts.get(s.value) ?? 0) : searched.length;
          return (
            <Link
              key={s.label}
              href={hrefFor(s.value)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                active ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {s.label}
              <span className={cn("tabular-nums", active ? "opacity-80" : "")}>{count}</span>
            </Link>
          );
        })}
      </nav>

      {rows.length === 0 ? (
        <EmptyState
          icon={KanbanSquare}
          title={q ? `Nothing matches “${q}”` : status ? "No founders with this status" : "Your pipeline is empty"}
          description={
            q ? "Try another name or clear the search." : status ? "Pick another status above." : "Shortlist founders from Discover to start tracking outreach."
          }
          action={emptyAction}
        />
      ) : (
        <PipelineTable rows={rows} />
      )}
    </div>
  );
}
