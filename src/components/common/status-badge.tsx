import { Badge } from "@/components/ui/badge";
import { statusLabel, type OutreachStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";

const TONE: Record<OutreachStatus, string> = {
  discovered: "bg-muted text-muted-foreground",
  shortlisted: "bg-accent text-accent-foreground",
  draft: "bg-[oklch(0.95_0.03_250)] text-[oklch(0.42_0.12_250)]",
  ready_to_send: "bg-[oklch(0.95_0.04_200)] text-[oklch(0.42_0.09_200)]",
  sent: "bg-[oklch(0.95_0.04_160)] text-[oklch(0.4_0.09_160)]",
  replied: "bg-success/15 text-success",
  follow_up: "bg-warning/20 text-[oklch(0.45_0.1_70)]",
  closed: "bg-secondary text-muted-foreground line-through decoration-1",
};

export function StatusBadge({ status, className }: { status: OutreachStatus; className?: string }) {
  return (
    <Badge variant="secondary" className={cn("font-medium", TONE[status], className)}>
      {statusLabel(status)}
    </Badge>
  );
}
