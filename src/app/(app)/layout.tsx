import Link from "next/link";
import { FlaskConical } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { Logo } from "@/components/layout/logo";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { MobileNav } from "@/components/layout/mobile-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  // Server-side authorization (the proxy redirect is only an optimisation).
  const { user, profile } = await requireProfile();
  const needsOnboarding = !profile.onboarding_completed_at;

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-sidebar lg:flex">
        <div className="flex h-14 items-center border-b px-4">
          <Logo href="/dashboard" />
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <SidebarNav />
        </div>
        <div className="border-t p-3 text-xs text-muted-foreground">
          FoundrReach never emails founders on your behalf.
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur sm:px-6">
          <MobileNav />
          <Logo href="/dashboard" className="lg:hidden" />
          <div className="ml-auto flex items-center gap-3">
            {profile.is_demo ? (
              <span className="hidden items-center gap-1 rounded-full border bg-muted px-2.5 py-1 text-xs text-muted-foreground sm:inline-flex">
                <FlaskConical className="size-3" aria-hidden /> Demo account
              </span>
            ) : null}
            <UserMenu name={profile.full_name} email={user.email ?? ""} isDemo={profile.is_demo} />
          </div>
        </header>

        {needsOnboarding ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-accent/60 px-4 py-2 text-sm text-accent-foreground sm:px-6">
            <span>Finish setting up your profile so recommendations and emails can use your real background.</span>
            <Button asChild size="sm">
              <Link href="/onboarding">Continue setup</Link>
            </Button>
          </div>
        ) : null}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
