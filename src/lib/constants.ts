import type { Database } from "@/types/database";

export type StartupStage = Database["public"]["Enums"]["startup_stage"];
export type SizeBand = Database["public"]["Enums"]["size_band"];
export type OutreachStatus = Database["public"]["Enums"]["outreach_status"];
export type RecordType = Database["public"]["Enums"]["record_type"];
export type EmailStatus = Database["public"]["Enums"]["email_status"];
export type SendMode = Database["public"]["Enums"]["send_mode"];

export const INDUSTRIES = [
  "Fintech",
  "Edtech",
  "Healthtech",
  "Agritech",
  "Developer Tools",
  "Artificial Intelligence",
  "B2B SaaS",
  "Consumer",
  "Retail Tech",
  "Logistics",
  "Climate & EV",
  "Spacetech",
  "Media & Content",
] as const;

export const STAGES: { value: StartupStage; label: string }[] = [
  { value: "idea", label: "Idea" },
  { value: "pre_seed", label: "Pre-seed" },
  { value: "seed", label: "Seed" },
  { value: "series_a", label: "Series A" },
  { value: "series_b", label: "Series B" },
  { value: "series_c_plus", label: "Series C+" },
  { value: "public", label: "Public" },
  { value: "bootstrapped", label: "Bootstrapped" },
];

export const SIZE_BANDS = ["1-10", "11-50", "51-200", "201-1000", "1000+"] as const satisfies readonly SizeBand[];

export const CITIES = ["Bengaluru", "Mumbai", "Delhi NCR", "Hyderabad", "Pune", "Chennai", "Kolkata", "Ahmedabad", "Remote"] as const;

export const OUTREACH_STATUSES: { value: OutreachStatus; label: string; description: string }[] = [
  { value: "discovered", label: "Discovered", description: "Saved while browsing" },
  { value: "shortlisted", label: "Shortlisted", description: "Worth reaching out to" },
  { value: "draft", label: "Draft", description: "Email draft in progress" },
  { value: "ready_to_send", label: "Ready to send", description: "Draft reviewed and final" },
  { value: "sent", label: "Sent", description: "Recorded as sent (see how)" },
  { value: "replied", label: "Replied", description: "Founder responded" },
  { value: "follow_up", label: "Follow-up", description: "Follow-up scheduled" },
  { value: "closed", label: "Closed", description: "No further action" },
];

export const SEND_MODE_LABELS: Record<SendMode, string> = {
  test_to_self: "Test sent to your inbox",
  simulated: "Simulated — no email was sent",
  manual_external: "Marked sent by you (outside FoundrReach)",
};

export const stageLabel = (s: StartupStage | null | undefined) =>
  STAGES.find((x) => x.value === s)?.label ?? "Stage unknown";

export const statusLabel = (s: OutreachStatus) => OUTREACH_STATUSES.find((x) => x.value === s)?.label ?? s;

/** Statuses that require a send_mode (mirrors the DB constraint outreach_sent_is_labelled). */
export const SENT_STATUSES: OutreachStatus[] = ["sent", "replied", "follow_up"];
