import { FileText, PenLine } from "lucide-react";

/** Shows where a profile field's current value came from. */
export function SourceTag({ source }: { source: "resume" | "user" | undefined }) {
  if (!source) return null;
  const resume = source === "resume";
  const Icon = resume ? FileText : PenLine;
  return (
    <span className="inline-flex items-center gap-1 rounded-full border bg-muted/60 px-2 py-0.5 text-[11px] font-normal text-muted-foreground">
      <Icon className="size-3" aria-hidden />
      {resume ? "From resume" : "Edited by you"}
    </span>
  );
}
