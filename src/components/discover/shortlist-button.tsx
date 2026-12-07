"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { addToOutreach } from "@/server/actions/outreach";

export function ShortlistButton({
  founderId,
  inPipeline,
  size = "sm",
}: {
  founderId: string;
  inPipeline: boolean;
  size?: "sm" | "default";
}) {
  const [pending, startTransition] = useTransition();
  const [added, setAdded] = useState(inPipeline);

  if (added) {
    return (
      <Button variant="outline" size={size} disabled aria-label="Already in pipeline">
        <Check /> In pipeline
      </Button>
    );
  }

  return (
    <Button
      variant="outline"
      size={size}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await addToOutreach({ founderId, status: "shortlisted" });
          if (res.ok) {
            setAdded(true);
            toast.success(res.message ?? "Added to pipeline");
          } else {
            toast.error(res.error);
          }
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" /> : <Star />} Shortlist
    </Button>
  );
}
