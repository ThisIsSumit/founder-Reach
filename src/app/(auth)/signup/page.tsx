import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Create account" };

/** `?name=` comes from the landing page's signature line. It only prefills the field; the server validates it on submit. */
function prefillName(raw: string | string[] | undefined): string | undefined {
  const value = (Array.isArray(raw) ? raw[0] : raw)?.replace(/\s+/g, " ").trim().slice(0, 120);
  return value || undefined;
}

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { name } = await searchParams;
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
        <p className="text-sm text-muted-foreground">Set up your profile in a few minutes. No credit card, no spam.</p>
      </div>
      <AuthForm mode="signup" defaultName={prefillName(name)} />
    </div>
  );
}
