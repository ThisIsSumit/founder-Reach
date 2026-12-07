import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { DemoButton } from "@/components/auth/demo-button";
import { Separator } from "@/components/ui/separator";
import { Notice } from "@/components/common/notice";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
        <p className="text-sm text-muted-foreground">Welcome back to FoundrReach.</p>
      </div>
      {error === "confirm" ? (
        <Notice>That confirmation link is invalid or has expired. Sign in, or sign up again to get a new link.</Notice>
      ) : null}
      <AuthForm mode="login" next={typeof next === "string" ? next : undefined} />
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <Separator className="flex-1" /> or <Separator className="flex-1" />
      </div>
      <div className="space-y-2">
        <DemoButton className="h-9 w-full" />
        <p className="text-center text-xs text-muted-foreground">For evaluators: a shared account with a fictional sample profile.</p>
      </div>
    </div>
  );
}
