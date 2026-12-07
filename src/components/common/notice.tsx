import { FlaskConical, Info } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Inline banner used to label sample data and not-yet-built features honestly. */
export function Notice({
  tone = "info",
  children,
  className,
}: {
  tone?: "info" | "sample";
  children: ReactNode;
  className?: string;
}) {
  const Icon = tone === "sample" ? FlaskConical : Info;
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-lg border px-3 py-2 text-xs",
        tone === "sample" ? "border-border bg-muted/60 text-muted-foreground" : "border-accent bg-accent/50 text-accent-foreground",
        className,
      )}
    >
      <Icon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}
