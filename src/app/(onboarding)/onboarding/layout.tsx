import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { requireUser } from "@/lib/auth";

export default async function OnboardingLayout({ children }: LayoutProps<"/onboarding">) {
  await requireUser();
  return (
    <div className="min-h-screen">
      <header className="flex h-14 items-center justify-between border-b bg-card px-4 sm:px-6">
        <Logo href="/dashboard" />
        <Link href="/dashboard" className="text-sm text-muted-foreground hover:text-foreground">
          Skip for now
        </Link>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
