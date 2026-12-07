"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { resetDemo } from "@/server/actions/demo";

export function ResetDemoButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() => {
        if (!window.confirm("Reset the demo profile, pipeline and drafts to their original sample state?")) return;
        startTransition(async () => {
          const res = await resetDemo();
          if (res.ok) {
            toast.success(res.message ?? "Reset");
            router.refresh();
          } else toast.error(res.error);
        });
      }}
    >
      {pending ? <Loader2 className="animate-spin" /> : <RotateCcw />} Reset demo data
    </Button>
  );
}
