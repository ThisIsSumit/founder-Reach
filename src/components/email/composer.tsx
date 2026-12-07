"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { CheckCircle2, Copy, History, Loader2, MailCheck, RefreshCw, Save, Sparkles, Wand2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Notice } from "@/components/common/notice";
import { FactsPanel } from "@/components/email/facts-panel";
import { saveDraft } from "@/server/actions/drafts";
import { generateEmail, type GeneratedDraft } from "@/server/actions/generate";
import { sendTestToSelf } from "@/server/actions/send";
import { updateOutreach } from "@/server/actions/outreach";
import { generatorLabel } from "@/lib/email/labels";
import type { EmailFact } from "@/lib/email/types";
import type { TestSend } from "@/lib/data/outreach";
import type { OutreachStatus } from "@/lib/constants";
import { countWords } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { EmailDraft } from "@/lib/types";

const MIN_WORDS = 80;
const MAX_WORDS = 140;

/** The generator output currently in the editor, so a save can record where the text came from. */
type Origin = {
  generator: string;
  facts: EmailFact[];
  subject: string;
  body: string;
  /** The text had already been edited by the user before this session (generator ends in "+edited"). */
  alreadyEdited: boolean;
  source: "ai" | "template";
  fallbackReason: string | null;
  /** Sentences the fact check deleted from the AI draft. */
  removed: string[];
};

/** Text waiting for the user's decision; never applied over unsaved edits automatically. */
type Pending = { title: string; subject: string; body: string; origin: Origin | null };

type Busy = "ai" | "template" | "save" | "ready" | "test" | null;

function originFromDraft(d: EmailDraft): Origin | null {
  if (d.generator === "manual") return null;
  const edited = d.generator.endsWith("+edited");
  const generator = edited ? d.generator.slice(0, -"+edited".length) : d.generator;
  return {
    generator,
    facts: Array.isArray(d.facts_used) ? (d.facts_used as unknown as EmailFact[]) : [],
    subject: d.subject,
    body: d.body,
    alreadyEdited: edited,
    source: generator.startsWith("template:") ? "template" : "ai",
    fallbackReason: null,
    removed: [],
  };
}

function originFromGenerated(g: GeneratedDraft): Origin {
  return { generator: g.generator, facts: g.facts, subject: g.subject, body: g.body, alreadyEdited: false, source: g.source, fallbackReason: g.fallbackReason, removed: g.removed ?? [] };
}

export function Composer({
  founderId,
  founderFirstName,
  outreachId,
  status,
  recipientLine,
  senderName,
  drafts,
  testSends,
  ai,
  testSend,
  sidebar,
}: {
  founderId: string;
  founderFirstName: string;
  outreachId: string | null;
  status: OutreachStatus | null;
  recipientLine: string;
  senderName: string;
  drafts: EmailDraft[];
  testSends: TestSend[];
  /** label: e.g. "Gemini (gemini-3.5-flash-lite)"; processor: external service that receives the facts, if any. */
  ai: { label: string | null; processor: string | null };
  testSend: { available: boolean; reason: string | null; providerLabel: string | null; inboxUrl: string | null };
  sidebar?: ReactNode;
}) {
  const router = useRouter();
  const latest = drafts[0];
  const greeting = `Hi ${founderFirstName},\n\n`;
  const [subject, setSubject] = useState(latest?.subject ?? "");
  const [body, setBody] = useState(latest?.body ?? greeting);
  const [origin, setOrigin] = useState<Origin | null>(latest ? originFromDraft(latest) : null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [variant, setVariant] = useState(0);
  const [busy, setBusy] = useState<Busy>(null);
  const [tab, setTab] = useState("edit");
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});

  const words = countWords(body);
  const inRange = words >= MIN_WORDS && words <= MAX_WORDS;
  const savedSubject = latest?.subject ?? "";
  const savedBody = latest?.body ?? greeting;
  const dirty = subject !== savedSubject || body !== savedBody;
  const empty = subject.trim() === "" && (body.trim() === "" || body.trim() === greeting.trim());
  const untouchedGenerated = origin !== null && subject === origin.subject && body === origin.body;
  const edited = origin ? origin.alreadyEdited || subject !== origin.subject || body !== origin.body : false;
  const latestTest = latest ? testSends.find((t) => t.draft_id === latest.id) : undefined;

  const apply = (p: Pending) => {
    setSubject(p.subject);
    setBody(p.body);
    setOrigin(p.origin);
    setPending(null);
    setErrors({});
    setTab("edit");
  };

  const generate = async (mode: "ai" | "template") => {
    setBusy(mode);
    try {
      const res = await generateEmail({ founderId, mode, variant });
      if (!res.ok || !res.data) {
        toast.error(res.ok ? "Nothing was generated" : res.error);
        return;
      }
      const g = res.data;
      setVariant((v) => v + 1);
      const next: Pending = {
        title: g.source === "ai" ? "AI draft (fact-checked)" : "Template draft (no AI)",
        subject: g.subject,
        body: g.body,
        origin: originFromGenerated(g),
      };
      // Only fill the editor directly when nothing the user wrote would be lost.
      if (empty || untouchedGenerated || !dirty) apply(next);
      else setPending(next);
      if (g.fallbackReason) toast.warning("AI draft not used", { description: "Showing the no-AI template instead. See the note under the editor." });
      else toast.success(res.message ?? "Draft generated");
    } catch {
      toast.error("Generation failed. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };

  const save = async (markReady: boolean) => {
    setBusy(markReady ? "ready" : "save");
    try {
      // Already saved and unchanged: just move the status, don't create a duplicate version.
      if (markReady && !dirty && latest && outreachId) {
        const res = await updateOutreach({ id: outreachId, status: "ready_to_send" });
        if (res.ok) {
          toast.success("Marked ready to send");
          router.refresh();
        } else toast.error(res.error);
        return;
      }
      const res = await saveDraft({
        founderId,
        subject,
        body,
        markReady,
        origin: origin
          ? { generator: origin.generator, facts: origin.facts.map((f) => ({ id: f.id, text: f.text })), edited }
          : undefined,
      });
      if (res.ok) {
        setErrors({});
        if (origin) setOrigin({ ...origin, subject, body, alreadyEdited: edited });
        toast.success(res.message ?? "Draft saved");
        router.refresh();
      } else {
        setErrors(res.fieldErrors ?? {});
        toast.error(res.error);
      }
    } catch {
      toast.error("Could not save. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };

  const test = async () => {
    if (!latest) return;
    setBusy("test");
    try {
      const res = await sendTestToSelf({ draftId: latest.id });
      if (res.ok) {
        toast.success(res.message ?? "Test sent", {
          action: res.data?.inboxUrl ? { label: "Open inbox", onClick: () => window.open(res.data!.inboxUrl!, "_blank", "noopener") } : undefined,
        });
        router.refresh();
      } else toast.error(res.error);
    } catch {
      toast.error("Could not send the test. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
      toast.success("Copied subject and body");
    } catch {
      toast.error("Your browser blocked clipboard access. Select the text and copy it manually.");
    }
  };

  const loadVersion = (d: EmailDraft) => {
    const p: Pending = { title: `Saved version v${d.version}`, subject: d.subject, body: d.body, origin: originFromDraft(d) };
    if (dirty) setPending(p);
    else apply(p);
  };

  const isBusy = busy !== null;
  const generated = variant > 0 || origin !== null;

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="min-w-0 lg:col-span-2">
        <CardHeader>
          <CardTitle>Compose</CardTitle>
          <CardDescription>
            Aim for {MIN_WORDS}–{MAX_WORDS} words: who you are, one genuine commonality, one specific reason, a polite ask.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {ai.label ? (
                <Button variant="outline" onClick={() => generate("ai")} disabled={isBusy}>
                  {busy === "ai" ? <Loader2 className="animate-spin" /> : generated ? <RefreshCw /> : <Sparkles />}
                  {busy === "ai" ? "Generating…" : generated ? "Regenerate with AI" : "Generate with AI"}
                </Button>
              ) : null}
              <Button variant={ai.label ? "ghost" : "outline"} onClick={() => generate("template")} disabled={isBusy}>
                {busy === "template" ? <Loader2 className="animate-spin" /> : <Wand2 />}
                {generated && !ai.label ? "Regenerate (no AI)" : "Generate without AI"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {ai.label
                ? `AI drafts use ${ai.label} and only the facts listed under “Facts used”. Drafts that mention anything else are rejected and replaced by the no-AI template.`
                : "No AI provider is available, so drafts come from a deterministic template built only from your profile and the founder's public facts."}
              {ai.processor ? ` Generating with AI sends those facts to ${ai.processor}.` : ""} Regenerating never overwrites unsaved edits.
            </p>
          </div>

          {pending ? (
            <div className="space-y-3 rounded-lg border border-primary/40 bg-primary/5 p-3" role="region" aria-label="Suggested draft">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-medium">{pending.title}</div>
                <Button variant="ghost" size="icon-sm" onClick={() => setPending(null)} aria-label="Discard suggestion">
                  <X />
                </Button>
              </div>
              <div className="text-sm">
                <span className="text-muted-foreground">Subject: </span>
                {pending.subject}
              </div>
              <div className="max-h-56 overflow-y-auto rounded-md bg-background p-2 text-sm whitespace-pre-wrap">{pending.body}</div>
              <p className="text-xs text-muted-foreground">You have unsaved edits, so this was not applied. Using it replaces the editor text; saved versions are kept.</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => apply(pending)}>
                  Replace editor text
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setPending(null)}>
                  Keep my edits
                </Button>
              </div>
            </div>
          ) : null}

          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="edit">Edit</TabsTrigger>
              <TabsTrigger value="preview">Preview</TabsTrigger>
            </TabsList>
            <TabsContent value="edit" className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  maxLength={200}
                  placeholder="Specific, e.g. “Built a PR-preview CLI: question about Dockline”"
                  aria-invalid={Boolean(errors.subject)}
                />
                {errors.subject ? <p className="text-xs text-destructive">{errors.subject[0]}</p> : null}
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="body">Email</Label>
                  <span className={cn("text-xs tabular-nums", inRange ? "text-success" : "text-muted-foreground")} aria-live="polite">
                    {words} words {inRange ? "· within range" : words < MIN_WORDS ? `· ${MIN_WORDS - words} to go` : `· ${words - MAX_WORDS} over`}
                  </span>
                </div>
                <Textarea
                  id="body"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={14}
                  maxLength={5000}
                  className="min-h-72 font-[inherit] leading-relaxed"
                  aria-invalid={Boolean(errors.body)}
                />
                {errors.body ? <p className="text-xs text-destructive">{errors.body[0]}</p> : null}
              </div>
            </TabsContent>
            <TabsContent value="preview" className="pt-2">
              <div className="overflow-hidden rounded-lg border">
                <dl className="space-y-1 border-b bg-muted/40 px-4 py-3 text-sm">
                  <div className="flex gap-2">
                    <dt className="w-16 shrink-0 text-muted-foreground">To</dt>
                    <dd className="min-w-0 wrap-break-word">{recipientLine}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-16 shrink-0 text-muted-foreground">From</dt>
                    <dd>{senderName} (you, from your own mail client)</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-16 shrink-0 text-muted-foreground">Subject</dt>
                    <dd className="min-w-0 font-medium wrap-break-word">{subject || <span className="text-muted-foreground">(no subject)</span>}</dd>
                  </div>
                </dl>
                <div className="px-4 py-4 text-sm leading-relaxed whitespace-pre-wrap">{body}</div>
              </div>
            </TabsContent>
          </Tabs>

          {origin?.fallbackReason && untouchedGenerated ? <Notice>{origin.fallbackReason}</Notice> : null}
          {origin?.removed.length && untouchedGenerated ? (
            <Notice>
              The fact check removed {origin.removed.length === 1 ? "a sentence" : `${origin.removed.length} sentences`} the facts didn&apos;t
              support: {origin.removed.map((r) => `“${r}”`).join(" ")}
            </Notice>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => save(false)} disabled={isBusy || !dirty}>
              {busy === "save" ? <Loader2 className="animate-spin" /> : <Save />} Save draft
            </Button>
            <Button variant="outline" onClick={() => save(true)} disabled={isBusy || (status === "ready_to_send" && !dirty)}>
              {busy === "ready" ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}
              {dirty || !latest ? "Save & mark ready to send" : "Mark ready to send"}
            </Button>
            <Button variant="ghost" onClick={copy} disabled={!subject && !body.trim()}>
              <Copy /> Copy
            </Button>
            {dirty && latest ? <span className="text-xs text-muted-foreground">Unsaved changes</span> : null}
          </div>

          <div className="space-y-2 rounded-lg border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-medium">Test send to yourself</div>
                <p className="text-xs text-muted-foreground">
                  Sends the latest saved version to your own address only. The founder receives nothing and the status doesn&apos;t change.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={test} disabled={isBusy || !latest || dirty || !testSend.available}>
                {busy === "test" ? <Loader2 className="animate-spin" /> : <MailCheck />} Send test to me
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {!testSend.available
                ? testSend.reason
                : !latest
                  ? "Save a draft first."
                  : dirty
                    ? "Save your changes first; the test uses the saved version."
                    : `Delivery: ${testSend.providerLabel}.`}
              {testSend.available && testSend.inboxUrl ? (
                <>
                  {" "}
                  <a href={testSend.inboxUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                    Open test inbox
                  </a>
                </>
              ) : null}
            </p>
            {latestTest ? (
              <p className={cn("text-xs", latestTest.status === "succeeded" ? "text-success" : "text-destructive")}>
                {latestTest.status === "succeeded"
                  ? `v${latest!.version} test sent to ${latestTest.recipient} ${formatDistanceToNow(new Date(latestTest.created_at), { addSuffix: true })}.`
                  : `Last test of v${latest!.version} failed: ${latestTest.error ?? "unknown error"}`}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <div className="min-w-0 space-y-4">
        <FactsPanel origin={origin} edited={edited} />

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="size-4" aria-hidden /> Versions
            </CardTitle>
            <CardDescription>Each save creates a new version.</CardDescription>
          </CardHeader>
          <CardContent>
            {drafts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No saved versions yet.</p>
            ) : (
              <ul className="space-y-2">
                {drafts.map((d) => {
                  const tested = testSends.some((t) => t.draft_id === d.id && t.status === "succeeded");
                  return (
                    <li key={d.id}>
                      <button type="button" onClick={() => loadVersion(d)} className="w-full rounded-lg border px-3 py-2 text-left hover:bg-muted/60">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">
                            v{d.version}
                            {tested ? <span className="ml-1.5 font-normal text-success">· tested</span> : null}
                          </span>
                          <span>{formatDistanceToNow(new Date(d.created_at), { addSuffix: true })}</span>
                        </div>
                        <div className="truncate text-sm">{d.subject}</div>
                        <div className="text-xs text-muted-foreground">
                          {d.word_count} words · {generatorLabel(d.generator)}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {sidebar}
      </div>
    </div>
  );
}
