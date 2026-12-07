"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, ChevronDown, FileSearch, Loader2, Quote, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { applyParsedResume, reparseResume } from "@/server/actions/profile";
import { defaultSelection, type ProfileSnapshot } from "@/lib/resume/apply";
import { CONTACT_KEYS, type ParsedResume } from "@/lib/resume/types";
import { cn } from "@/lib/utils";

const CONTACT_LABELS: Record<string, string> = {
  full_name: "Name",
  headline: "Headline",
  location: "Location",
  linkedin_url: "LinkedIn",
  github_url: "GitHub",
  portfolio_url: "Portfolio",
};

type Row = { key: string; title: string; detail?: string; evidence: string; method: "rules" | "ai"; note?: string; disabled?: boolean };

function lower(s: string) {
  return s.trim().toLowerCase();
}

export function ResumeReview({
  parsed,
  profile,
  appliedAt,
  nextHref,
  applyLabel = "Add selected to my profile",
}: {
  parsed: ParsedResume;
  profile: ProfileSnapshot;
  appliedAt: string | null;
  /** Where to go after applying (e.g. the next onboarding step). */
  nextHref?: string;
  applyLabel?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useState<Set<string>>(() => new Set(defaultSelection(profile, parsed)));
  const [openEvidence, setOpenEvidence] = useState<string | null>(null);

  const groups = useMemo(() => {
    const has = (list: string[], v: string) => list.some((x) => lower(x) === lower(v));
    const g: { id: string; label: string; rows: Row[]; compact?: boolean }[] = [];

    const contactRows: Row[] = CONTACT_KEYS.flatMap((k) => {
      const f = parsed.contact[k];
      if (!f) return [];
      const current = profile[k];
      const same = current === f.value;
      return [
        {
          key: `contact.${k}`,
          title: f.value,
          detail: CONTACT_LABELS[k],
          evidence: f.evidence,
          method: f.method,
          note: same ? "Already in your profile" : current ? `Replaces “${current}”` : undefined,
          disabled: same,
        },
      ];
    });
    if (contactRows.length) g.push({ id: "contact", label: "Basics", rows: contactRows });

    const eduRows = parsed.education.map((e, i) => ({
      key: `education.${i}`,
      title: e.institution,
      detail: [e.degree, e.field, [e.start, e.end].filter(Boolean).join(" – "), e.grade].filter(Boolean).join(" · "),
      evidence: e.evidence,
      method: e.method,
      disabled: profile.education.some((x) => lower(x.institution) === lower(e.institution) && lower(x.degree) === lower(e.degree)),
    }));
    if (eduRows.length) g.push({ id: "education", label: "Education", rows: eduRows });

    const expRows = parsed.experience.map((e, i) => ({
      key: `experience.${i}`,
      title: `${e.role} · ${e.company}`,
      detail: [[e.start, e.end].filter(Boolean).join(" – "), e.summary].filter(Boolean).join(" · "),
      evidence: e.evidence,
      method: e.method,
      disabled: profile.experience.some((x) => lower(x.company) === lower(e.company) && lower(x.role) === lower(e.role)),
    }));
    if (expRows.length) g.push({ id: "experience", label: "Experience", rows: expRows });

    const projRows = parsed.projects.map((p, i) => ({
      key: `projects.${i}`,
      title: p.name,
      detail: [p.tech.join(", "), p.description].filter(Boolean).join(" · "),
      evidence: p.evidence,
      method: p.method,
      disabled: profile.projects.some((x) => lower(x.name) === lower(p.name)),
    }));
    if (projRows.length) g.push({ id: "projects", label: "Projects", rows: projRows });

    for (const [id, label, list] of [
      ["skills", "Skills", profile.skills],
      ["achievements", "Achievements & certifications", profile.achievements],
      ["interests", "Interests", profile.interests],
    ] as const) {
      const rows = parsed[id].map((f, i) => ({
        key: `${id}.${i}`,
        title: f.value,
        evidence: f.evidence,
        method: f.method,
        disabled: has(list as string[], f.value),
      }));
      if (rows.length) g.push({ id, label, rows, compact: id !== "achievements" });
    }
    return g;
  }, [parsed, profile]);

  const allRows = groups.flatMap((g) => g.rows);
  const selectable = allRows.filter((r) => !r.disabled);
  const count = selectable.filter((r) => selected.has(r.key)).length;
  const toggle = (key: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });

  const apply = () =>
    startTransition(async () => {
      const res = await applyParsedResume(selectable.filter((r) => selected.has(r.key)).map((r) => r.key));
      if (res.ok) {
        toast.success(res.message ?? "Profile updated");
        if (nextHref) router.push(nextHref);
        router.refresh();
      } else toast.error(res.error);
    });

  const reparse = () =>
    startTransition(async () => {
      const res = await reparseResume();
      if (res.ok) {
        toast.success(res.message ?? "Re-parsed");
        router.refresh();
      } else toast.error(res.error);
    });

  const usedAI = parsed.parserVersion.includes("+");

  return (
    <section aria-labelledby="review-title" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 id="review-title" className="flex items-center gap-2 text-sm font-semibold">
            <FileSearch className="size-4 text-primary" aria-hidden /> What we found in your resume
          </h3>
          <p className="text-xs text-muted-foreground">
            Only text that appears in your resume is shown. Tick what you want in your profile — you can edit everything afterwards.
            {usedAI ? " Some items were extracted with AI (marked) and kept only where the exact text appears in your resume." : " Extracted with deterministic rules (no AI)."}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={reparse} disabled={pending}>
          <RefreshCw /> Re-run extraction
        </Button>
      </div>

      {parsed.warnings.length ? (
        <ul className="space-y-1 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs" aria-label="Parser notes">
          {parsed.warnings.map((w, i) => (
            <li key={i} className="flex gap-2">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
              <span>{w}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {allRows.length === 0 ? (
        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          We couldn&apos;t identify structured details in this resume. Please fill in your profile manually in the next steps.
        </p>
      ) : (
        <div className="space-y-4">
          {groups.map((g) => (
            <div key={g.id} className="rounded-lg border bg-card">
              <div className="flex items-center justify-between border-b px-3 py-2">
                <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{g.label}</span>
                <span className="text-xs text-muted-foreground">{g.rows.length}</span>
              </div>
              {g.compact ? (
                <div className="space-y-2 p-3">
                  <ul className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
                    {g.rows.map((r) => {
                      const id = `sel-${r.key}`;
                      return (
                        <li key={r.key} className={cn("flex min-w-0 items-center gap-2", r.disabled && "opacity-60")}>
                          <Checkbox
                            id={id}
                            checked={!r.disabled && selected.has(r.key)}
                            disabled={r.disabled || pending}
                            onCheckedChange={(v) => toggle(r.key, v === true)}
                          />
                          <label htmlFor={id} className="flex min-w-0 items-center gap-1 text-sm">
                            <span className="truncate">{r.title}</span>
                            {r.method === "ai" ? <Sparkles className="size-3 shrink-0 text-primary" aria-label="Extracted by AI" /> : null}
                            {r.disabled ? <Check className="size-3 shrink-0 text-muted-foreground" aria-label="Already in profile" /> : null}
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                    onClick={() => setOpenEvidence(openEvidence === g.id ? null : g.id)}
                    aria-expanded={openEvidence === g.id}
                  >
                    <Quote className="size-3" aria-hidden /> Source in resume
                    <ChevronDown className={cn("size-3 transition-transform", openEvidence === g.id && "rotate-180")} aria-hidden />
                  </button>
                  {openEvidence === g.id ? (
                    <pre className="max-h-40 overflow-auto rounded bg-muted p-2 text-[11px] whitespace-pre-wrap">
                      {[...new Set(g.rows.map((r) => r.evidence))].join("\n")}
                    </pre>
                  ) : null}
                </div>
              ) : (
              <ul className="divide-y">
                {g.rows.map((r) => {
                  const id = `sel-${r.key}`;
                  return (
                    <li key={r.key} className={cn("px-3 py-2", r.disabled && "opacity-60")}>
                      <div className="flex items-start gap-3">
                        <Checkbox
                          id={id}
                          checked={!r.disabled && selected.has(r.key)}
                          disabled={r.disabled || pending}
                          onCheckedChange={(v) => toggle(r.key, v === true)}
                          className="mt-0.5"
                          aria-describedby={r.detail ? `${id}-d` : undefined}
                        />
                        <div className="min-w-0 flex-1">
                          <label htmlFor={id} className="flex flex-wrap items-center gap-2 text-sm font-medium">
                            {r.title}
                            {r.method === "ai" ? (
                              <Badge variant="outline" className="gap-1 font-normal">
                                <Sparkles className="size-3" aria-hidden /> AI
                              </Badge>
                            ) : null}
                            {r.disabled ? (
                              <span className="inline-flex items-center gap-1 text-xs font-normal text-muted-foreground">
                                <Check className="size-3" aria-hidden /> In profile
                              </span>
                            ) : null}
                          </label>
                          {r.detail ? (
                            <p id={`${id}-d`} className="line-clamp-2 text-xs text-muted-foreground">
                              {r.detail}
                            </p>
                          ) : null}
                          {r.note && !r.disabled ? <p className="text-xs text-warning">{r.note}</p> : null}
                          <button
                            type="button"
                            className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                            onClick={() => setOpenEvidence(openEvidence === r.key ? null : r.key)}
                            aria-expanded={openEvidence === r.key}
                          >
                            <Quote className="size-3" aria-hidden /> Source in resume
                            <ChevronDown className={cn("size-3 transition-transform", openEvidence === r.key && "rotate-180")} aria-hidden />
                          </button>
                          {openEvidence === r.key ? (
                            <pre className="mt-1 max-h-40 overflow-auto rounded bg-muted p-2 text-[11px] whitespace-pre-wrap">{r.evidence}</pre>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => setSelected(new Set(selectable.map((r) => r.key)))} disabled={pending}>
            Select all
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setSelected(new Set())} disabled={pending}>
            Select none
          </Button>
        </div>
        <div className="flex items-center gap-3">
          {appliedAt ? <span className="text-xs text-muted-foreground">Last applied {new Date(appliedAt).toLocaleString()}</span> : null}
          <Button onClick={apply} disabled={pending || count === 0}>
            {pending ? <Loader2 className="animate-spin" /> : <Check />} {applyLabel} ({count})
          </Button>
        </div>
      </div>
    </section>
  );
}
