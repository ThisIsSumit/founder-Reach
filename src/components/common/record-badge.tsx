import { BadgeCheck, CircleDashed, FlaskConical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { RecordType } from "@/lib/constants";
import { cn } from "@/lib/utils";

const CONFIG: Record<RecordType, { label: string; hint: string; className: string; Icon: typeof BadgeCheck }> = {
  verified: {
    label: "Verified",
    hint: "Each fact shown is backed by a quote that was re-checked on its public source page.",
    className: "bg-success/10 text-success border-success/20",
    Icon: BadgeCheck,
  },
  unverified: {
    label: "Partially sourced",
    hint: "Some evidence for this record could not be re-confirmed on its source page.",
    className: "bg-warning/15 text-[oklch(0.45_0.1_70)] border-warning/30",
    Icon: CircleDashed,
  },
  sample: {
    label: "Sample",
    hint: "Fictional record for demonstration. Not a real company or person.",
    className: "bg-muted text-muted-foreground border-border",
    Icon: FlaskConical,
  },
};

export function RecordBadge({ type, className }: { type: RecordType; className?: string }) {
  const c = CONFIG[type];
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant="outline" className={cn("cursor-default", c.className, className)}>
          <c.Icon aria-hidden />
          {c.label}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>{c.hint}</TooltipContent>
    </Tooltip>
  );
}
