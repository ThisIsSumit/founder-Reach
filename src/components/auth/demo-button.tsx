"use client";

import { useTransition } from "react";
import { FlaskConical, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { signInAsDemo } from "@/server/actions/auth";

export function DemoButton({ className, label = "Explore the demo account" }: { className?: string; label?: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      className={className}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          // On success the action redirects; it only returns on failure.
          const res = await signInAsDemo();
          if (res && !res.ok) toast.error(res.error);
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" /> : <FlaskConical />} {label}
    </Button>
  );
}
