"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { removeResume, uploadResume } from "@/server/actions/profile";

export function ResumeUpload({
  hasResume,
  filename,
  uploadedAt,
  resumeText,
  aiProcessor,
}: Readonly<{
  hasResume: boolean;
  filename: string | null;
  uploadedAt: string | null;
  resumeText: string | null;
  /** External AI service that may receive resume text (null = none). */
  aiProcessor: string | null;
}>) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showText, setShowText] = useState(false);

  const onFile = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > 5 * 1024 * 1024) {
      setError("The PDF must be 5 MB or smaller.");
      return;
    }
    const fd = new FormData();
    fd.set("resume", file);
    startTransition(async () => {
      const res = await uploadResume(fd);
      if (res.ok) {
        toast.success(res.message ?? "Resume uploaded");
        router.refresh();
      } else {
        setError(res.error);
      }
      if (inputRef.current) inputRef.current.value = "";
    });
  };

  return (
    <div className="space-y-3">
      <div
        className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card px-6 py-8 text-center"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          onFile(e.dataTransfer.files?.[0]);
        }}
      >
        <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
          {pending ? <Loader2 className="size-5 animate-spin" /> : <FileText className="size-5" aria-hidden />}
        </div>
        <p className="text-sm font-medium">{hasResume ? "Replace your resume" : "Upload your resume (PDF)"}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Text-based PDF, up to 5 MB. Stored privately. We extract only what&apos;s written in it — you review before anything is saved to your profile.
          {aiProcessor
            ? ` If our rules can't read a section, the resume text (with email and phone removed) is sent to ${aiProcessor} to extract it.`
            : null}
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          id="resume-file"
          onChange={(e) => onFile(e.target.files?.[0])}
          disabled={pending}
        />
        <Button className="mt-4" variant="outline" onClick={() => inputRef.current?.click()} disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Upload />} {pending ? "Reading your resume…" : "Choose PDF"}
        </Button>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {hasResume ? (
        <div className="rounded-lg border bg-card p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 text-sm">
              <span className="font-medium break-all">{filename ?? "resume.pdf"}</span>
              {uploadedAt ? <span className="text-muted-foreground"> · uploaded {new Date(uploadedAt).toLocaleString()}</span> : null}
              {resumeText ? <span className="text-muted-foreground"> · {resumeText.length.toLocaleString()} characters extracted</span> : null}
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" size="sm" onClick={() => setShowText((s) => !s)}>
                {showText ? "Hide text" : "View extracted text"}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    const res = await removeResume();
                    if (res.ok) {
                      toast.success("Resume removed");
                      router.refresh();
                    } else toast.error(res.error);
                  })
                }
              >
                <Trash2 /> Remove
              </Button>
            </div>
          </div>
          {showText && resumeText ? (
            <pre className="mt-3 max-h-72 overflow-auto rounded-md bg-muted p-3 text-xs whitespace-pre-wrap">{resumeText}</pre>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
