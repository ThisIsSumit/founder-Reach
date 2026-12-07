import { format, formatDistanceToNow } from "date-fns";
import { ArrowRight, CalendarClock, FilePen, MailCheck, NotebookPen, Plus, type LucideIcon } from "lucide-react";
import { SEND_MODE_LABELS, statusLabel, type OutreachStatus, type SendMode } from "@/lib/constants";
import { generatorLabel } from "@/lib/email/labels";
import type { ActivityEvent } from "@/lib/types";

type Meta = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : null);

function describe(e: ActivityEvent): { icon: LucideIcon; text: string; detail?: string } {
  const meta = (e.meta ?? {}) as Meta;
  switch (e.type) {
    case "outreach_created":
      return { icon: Plus, text: `Added to pipeline as ${statusLabel(e.to_status as OutreachStatus)}` };
    case "status_changed": {
      const via = str(meta.sent_via) as SendMode | null;
      return {
        icon: ArrowRight,
        text: `${e.from_status ? statusLabel(e.from_status) : "?"} → ${e.to_status ? statusLabel(e.to_status) : "?"}`,
        detail: e.to_status === "sent" && via ? SEND_MODE_LABELS[via] : undefined,
      };
    }
    case "draft_saved": {
      const gen = str(meta.generator);
      return { icon: FilePen, text: `Saved draft v${String(meta.version ?? "?")}`, detail: gen ? generatorLabel(gen) : undefined };
    }
    case "email_sent":
      return {
        icon: MailCheck,
        text: `Test of draft v${String(meta.draft_version ?? "?")} sent to your own inbox`,
        detail: `Via ${str(meta.provider) ?? "test provider"}. Not sent to the founder.`,
      };
    case "note_added":
      return { icon: NotebookPen, text: meta.cleared ? "Notes cleared" : "Notes updated" };
    case "follow_up_set": {
      const d = str(meta.follow_up_at);
      return { icon: CalendarClock, text: d ? `Follow-up set for ${format(new Date(`${d}T00:00:00`), "d MMM yyyy")}` : "Follow-up date cleared" };
    }
    default:
      return { icon: ArrowRight, text: e.type };
  }
}

/** Chronological record of what happened with one founder. Server component. */
export function ActivityTimeline({ events }: { events: ActivityEvent[] }) {
  if (!events.length) return <p className="text-sm text-muted-foreground">No activity yet.</p>;
  return (
    <ol className="space-y-3" aria-label="Activity history">
      {events.map((e) => {
        const d = describe(e);
        const Icon = d.icon;
        return (
          <li key={e.id} className="flex gap-2.5">
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Icon className="size-3.5" aria-hidden />
            </span>
            <div className="min-w-0 text-sm">
              <div>{d.text}</div>
              {d.detail ? <div className="text-xs text-muted-foreground">{d.detail}</div> : null}
              <time dateTime={e.created_at} title={format(new Date(e.created_at), "d MMM yyyy, HH:mm")} className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(e.created_at), { addSuffix: true })}
              </time>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
