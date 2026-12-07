import Link from "next/link";
import type { Metadata } from "next";
import { formatDistanceToNow } from "date-fns";
import { Mail, PenLine } from "lucide-react";
import { listOutreach } from "@/lib/data/outreach";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { StatusBadge } from "@/components/common/status-badge";
import { RecordBadge } from "@/components/common/record-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Email drafts" };

export default async function ComposeIndexPage() {
  const rows = await listOutreach();
  const withDrafts = rows.filter((r) => r.drafts.length > 0);
  const withoutDrafts = rows.filter((r) => r.drafts.length === 0 && ["shortlisted", "discovered"].includes(r.status));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Email drafts"
        description="Write, edit and version cold emails for founders in your pipeline. Nothing is sent to founders from here."
      />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Drafts</h2>
        {withDrafts.length === 0 ? (
          <EmptyState
            icon={Mail}
            title="No drafts yet"
            description="Open a founder profile and choose “Write email” to start a draft."
            action={
              <Button asChild>
                <Link href="/discover">Find founders</Link>
              </Button>
            }
          />
        ) : (
          <Card className="gap-0 py-0">
            <ul className="divide-y">
              {withDrafts.map((r) => {
                const latest = [...r.drafts].sort((a, b) => b.version - a.version)[0];
                return (
                  <li key={r.id}>
                    <Link href={`/compose/${r.founder_id}`} className="flex flex-col gap-1 px-4 py-3 hover:bg-muted/50 sm:flex-row sm:items-center sm:gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium">{r.founder.full_name}</span>
                          <span className="text-xs text-muted-foreground">{r.founder.startup.name}</span>
                          <RecordBadge type={r.founder.record_type} />
                        </div>
                        <p className="truncate text-sm text-muted-foreground">{latest.subject}</p>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>v{latest.version}</span>
                        <span>{formatDistanceToNow(new Date(latest.updated_at), { addSuffix: true })}</span>
                        <StatusBadge status={r.status} />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </section>

      {withoutDrafts.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold">Shortlisted, no draft yet</h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {withoutDrafts.map((r) => (
              <Card key={r.id} size="sm" className="flex-row items-center justify-between gap-2 px-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{r.founder.full_name}</div>
                  <div className="truncate text-xs text-muted-foreground">{r.founder.startup.name}</div>
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link href={`/compose/${r.founder_id}`}>
                    <PenLine /> Write
                  </Link>
                </Button>
              </Card>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
