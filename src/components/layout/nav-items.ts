import { Compass, KanbanSquare, LayoutDashboard, Mail, Settings, Sparkles, UserRound, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; match?: string[] };

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/discover", label: "Discover", icon: Compass, match: ["/discover", "/founders"] },
  { href: "/matches", label: "My matches", icon: Sparkles },
  { href: "/pipeline", label: "Outreach pipeline", icon: KanbanSquare },
  { href: "/compose", label: "Email drafts", icon: Mail },
  { href: "/profile", label: "My profile", icon: UserRound },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function isActive(item: NavItem, pathname: string) {
  const prefixes = item.match ?? [item.href];
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
