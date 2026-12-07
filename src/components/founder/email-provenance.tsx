import { MailCheck, MailQuestion, MailSearch, MailX } from "lucide-react";
import { SourceLink } from "@/components/common/source-link";
import type { Founder } from "@/lib/types";

/** Shows a founder's public email only together with where it was found — or what was searched when none was. */
export function EmailProvenance({ founder }: Readonly<{ founder: Founder }>) {
  if (founder.public_email) {
    const verified = founder.email_status === "verified_public";
    const Icon = verified ? MailCheck : MailQuestion;
    return (
      <div className="flex items-start gap-2 text-sm">
        <Icon className={`mt-0.5 size-4 ${verified ? "text-success" : "text-warning"}`} aria-hidden />
        <div className="min-w-0">
          <div className="font-medium break-all">{founder.public_email}</div>
          <p className="text-xs text-muted-foreground">
            {verified ? "Published by the founder (verified source)." : "Not verified — confirm before using."}
          </p>
          {founder.email_source_url ? <SourceLink href={founder.email_source_url} label="Where this email was found" /> : null}
        </div>
      </div>
    );
  }

  if (founder.email_status === "not_available" && founder.contact_sources_checked.length > 0) {
    return (
      <div className="flex items-start gap-2 text-sm">
        <MailX className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
        <div className="min-w-0 space-y-1">
          <div className="font-medium">No public email found</div>
          <p className="text-xs text-muted-foreground">
            {founder.contact_checked_at ? `Checked on ${founder.contact_checked_at}: ` : "Checked: "}
            none of these pages publish a personal email for this founder. We never guess email patterns.
          </p>
          <ul className="space-y-0.5">
            {founder.contact_sources_checked.map((u) => (
              <li key={u}>
                <SourceLink href={u} label={u.replace(/^https?:\/\/(www\.)?/, "")} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  const unknown = founder.email_status === "unknown";
  const Icon = unknown ? MailSearch : MailX;
  return (
    <div className="flex items-start gap-2 text-sm">
      <Icon className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
      <div>
        <div className="font-medium">{unknown ? "Email not researched yet" : "No public email on record"}</div>
        <p className="text-xs text-muted-foreground">
          We only store emails the founder has published themselves. We never guess email patterns.
        </p>
      </div>
    </div>
  );
}
