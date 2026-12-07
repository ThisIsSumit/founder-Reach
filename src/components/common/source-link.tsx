import { ExternalLink } from "lucide-react";
import { hostname } from "@/lib/text";
import { cn } from "@/lib/utils";

/** Outbound link to a public source. Sample-data placeholder URLs are shown but marked. */
export function SourceLink({ href, label, className }: { href: string; label?: string; className?: string }) {
  const isSample = hostname(href) === "example.com";
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className={cn(
        "inline-flex max-w-full items-center gap-1 truncate text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline",
        className,
      )}
    >
      <ExternalLink className="size-3 shrink-0" aria-hidden />
      <span className="truncate">{label ?? hostname(href)}</span>
      {isSample ? <span className="text-[10px] uppercase tracking-wide">(sample placeholder)</span> : null}
    </a>
  );
}
