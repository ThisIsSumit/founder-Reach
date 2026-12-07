"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Clock, FlaskConical, Loader2, MoreHorizontal, NotebookPen, PenLine, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RecordBadge } from "@/components/common/record-badge";
import { OUTREACH_STATUSES, SEND_MODE_LABELS, SENT_STATUSES, type OutreachStatus } from "@/lib/constants";
import { removeOutreach, updateOutreach } from "@/server/actions/outreach";
import type { OutreachRow } from "@/lib/data/outreach";

type PendingSend = { id: string; status: OutreachStatus } | null;

export function PipelineTable({ rows }: { rows: OutreachRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const [pendingSend, setPendingSend] = useState<PendingSend>(null);
  const [notesFor, setNotesFor] = useState<OutreachRow | null>(null);
  const [notesDraft, setNotesDraft] = useState("");

  const run = (id: string, fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) => {
    setBusyId(id);
    startTransition(async () => {
      const res = await fn();
      setBusyId(null);
      if (res.ok) {
        toast.success(res.message ?? "Saved");
        router.refresh();
      } else toast.error(res.error ?? "Something went wrong");
    });
  };

  const onStatusChange = (row: OutreachRow, status: OutreachStatus) => {
    if (SENT_STATUSES.includes(status) && !row.sent_via) {
      setPendingSend({ id: row.id, status });
      return;
    }
    run(row.id, () => updateOutreach({ id: row.id, status }));
  };

  return (
    <>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-48">Founder</TableHead>
              <TableHead className="min-w-36">Company</TableHead>
              <TableHead className="min-w-40">Status</TableHead>
              <TableHead className="min-w-40">Email</TableHead>
              <TableHead className="min-w-36">Follow-up</TableHead>
              <TableHead className="min-w-28">Updated</TableHead>
              <TableHead className="w-10">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const busy = busyId === row.id;
              const latest = [...row.drafts].sort((a, b) => b.version - a.version)[0];
              return (
                <TableRow key={row.id} data-busy={busy || undefined} className="data-busy:opacity-60">
                  <TableCell>
                    <Link href={`/founders/${row.founder_id}`} className="font-medium hover:underline">
                      {row.founder.full_name}
                    </Link>
                    <div className="text-xs text-muted-foreground">{row.founder.designation}</div>
                    {row.notes ? <div className="mt-1 line-clamp-1 max-w-56 text-xs text-muted-foreground">“{row.notes}”</div> : null}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <Link href={`/discover/${row.founder.startup.slug}`} className="hover:underline">
                        {row.founder.startup.name}
                      </Link>
                      <RecordBadge type={row.founder.record_type} />
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Select value={row.status} onValueChange={(v) => onStatusChange(row, v as OutreachStatus)} disabled={busy}>
                        <SelectTrigger size="sm" className="w-36" aria-label={`Status for ${row.founder.full_name}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {OUTREACH_STATUSES.map((s) => (
                            <SelectItem key={s.value} value={s.value}>
                              {s.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {busy ? <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Saving" /> : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">
                    {row.sent_via ? (
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        {row.sent_via === "simulated" ? <FlaskConical className="size-3" aria-hidden /> : null}
                        {SEND_MODE_LABELS[row.sent_via]}
                      </span>
                    ) : latest ? (
                      <Link href={`/compose/${row.founder_id}`} className="text-muted-foreground hover:underline">
                        Draft v{latest.version}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">No draft</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Input
                      type="date"
                      defaultValue={row.follow_up_at ?? ""}
                      className="h-8 w-36 text-xs"
                      aria-label={`Follow-up date for ${row.founder.full_name}`}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v)) {
                          run(row.id, () => updateOutreach({ id: row.id, followUpAt: v || null }));
                        }
                      }}
                    />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{format(new Date(row.updated_at), "d MMM yyyy")}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${row.founder.full_name}`}>
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/compose/${row.founder_id}`}>
                            <PenLine /> {latest ? "Edit draft" : "Write email"}
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href={`/compose/${row.founder_id}#activity`}>
                            <Clock /> Activity history
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href={`/founders/${row.founder_id}`}>
                            <UserRound /> View founder
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() => {
                            setNotesFor(row);
                            setNotesDraft(row.notes ?? "");
                          }}
                        >
                          <NotebookPen /> Edit notes
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onSelect={() => run(row.id, () => removeOutreach(row.id))}>
                          <Trash2 /> Remove
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Ask HOW it was sent — FoundrReach never claims a send that didn't happen. */}
      <Dialog open={Boolean(pendingSend)} onOpenChange={(o) => !o && setPendingSend(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>How was this email sent?</DialogTitle>
            <DialogDescription>
              FoundrReach does not email founders. Record what actually happened so your pipeline stays truthful.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Button
              variant="outline"
              className="h-auto justify-start py-3 text-left whitespace-normal"
              onClick={() => {
                const p = pendingSend!;
                setPendingSend(null);
                run(p.id, () => updateOutreach({ id: p.id, status: p.status, sentVia: "manual_external" }));
              }}
            >
              <div>
                <div className="font-medium">I sent it myself</div>
                <div className="text-xs text-muted-foreground">From my own Gmail/Outlook. Labelled “Marked sent by you”.</div>
              </div>
            </Button>
            <Button
              variant="outline"
              className="h-auto justify-start py-3 text-left whitespace-normal"
              onClick={() => {
                const p = pendingSend!;
                setPendingSend(null);
                run(p.id, () => updateOutreach({ id: p.id, status: p.status, sentVia: "simulated" }));
              }}
            >
              <div>
                <div className="font-medium">Simulate for the demo</div>
                <div className="text-xs text-muted-foreground">No email is sent. Labelled “Simulated — no email was sent”.</div>
              </div>
            </Button>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPendingSend(null)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(notesFor)} onOpenChange={(o) => !o && setNotesFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Notes · {notesFor?.founder.full_name}</DialogTitle>
            <DialogDescription>Private to you.</DialogDescription>
          </DialogHeader>
          <Textarea value={notesDraft} onChange={(e) => setNotesDraft(e.target.value)} rows={6} maxLength={5000} aria-label="Notes" />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setNotesFor(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                const row = notesFor!;
                setNotesFor(null);
                run(row.id, () => updateOutreach({ id: row.id, notes: notesDraft }));
              }}
            >
              Save notes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
