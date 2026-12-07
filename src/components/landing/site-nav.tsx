"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/layout/logo";

const LINKS = [
  { href: "/#how", label: "How it works" },
  { href: "/#features", label: "Features" },
  { href: "/#about", label: "About" },
];

/** Minimal sticky bar. Below 760px the anchors fold into a menu; the primary action stays visible. */
export function SiteNav({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="lp-nav">
      <div className="lp-wrap lp-nav__bar">
        <Logo />
        <nav aria-label="Main" className="lp-nav__links">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="lp-nav__actions">
          {signedIn ? (
            <Link href="/dashboard" className="lp-btn lp-btn--primary lp-btn--sm">
              Open dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="lp-nav__signin">
                Sign in
              </Link>
              <Link href="/signup" className="lp-btn lp-btn--primary lp-btn--sm">
                Get started
              </Link>
            </>
          )}
          <button
            type="button"
            className="lp-nav__toggle"
            aria-expanded={open}
            aria-controls="lp-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X aria-hidden /> : <Menu aria-hidden />}
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          </button>
        </div>
      </div>
      <div id="lp-menu" className="lp-nav__menu" hidden={!open}>
        <nav aria-label="Main, mobile" className="lp-wrap">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          {signedIn ? null : (
            <Link href="/login" onClick={() => setOpen(false)}>
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
