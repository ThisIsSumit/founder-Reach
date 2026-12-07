"use client";

import Link from "next/link";
import { DemoButton } from "@/components/auth/demo-button";
import { useCase } from "@/components/landing/case-context";
import { Logo } from "@/components/layout/logo";

/**
 * The close resolves the case: the letter's sign-off, with the visitor's own
 * signature line holding the call to action. Greet-and-hold cues, so the last
 * screen is never empty while the stage slides in.
 */
export function Closing({ signedIn }: { signedIn: boolean }) {
  const c = useCase();
  return (
    <section id="start" aria-labelledby="start-heading" className="lp-close" data-sc-act="pin" data-sc-span="1.3" data-lp-pin-optional="motion">
      <div data-sc-stage className="lp-close__stage">
        <div className="lp-wrap lp-close__inner">
          <h2 id="start-heading" className="lp-close__h" data-sc-cue="0 1 0 0">
            Your next meaningful connection starts here.
          </h2>
          <div className="lp-sign" data-sc-cue="0 1 0 0">
            <p className="lp-sign__off">Best,</p>
            {signedIn ? (
              <div className="lp-sign__line">
                <span className="lp-sign__name" aria-hidden>
                  your name
                </span>
                <Link href="/dashboard" className="lp-btn lp-btn--primary">
                  Open dashboard
                </Link>
              </div>
            ) : (
              // A plain GET form, so it works before hydration and without JS:
              // the name rides to /signup?name=… and prefills the sign-up form.
              <form action="/signup" method="get" className="lp-sign__line">
                <label htmlFor="lp-sign-name" className="sr-only">
                  Your name
                </label>
                <input
                  id="lp-sign-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  maxLength={120}
                  placeholder="your name"
                  className="lp-sign__input"
                />
                <button type="submit" className="lp-btn lp-btn--primary">
                  Get started
                </button>
              </form>
            )}
            <p className="lp-sign__note">
              {c.persona.fullName} is a sample. The next email is yours, and it starts with your resume.
              {signedIn ? null : (
                <>
                  {" "}
                  Not ready? <DemoButton className="lp-sign__demo" label="Explore the demo account" />
                </>
              )}
            </p>
          </div>
        </div>

        <footer className="lp-foot">
          <div className="lp-wrap lp-foot__grid">
            <div className="lp-foot__brand">
              <Logo />
              <p>The right people. The right introduction.</p>
            </div>
            <nav aria-label="Product" className="lp-foot__col">
              <p className="lp-foot__k">Product</p>
              <Link href="/#how">How it works</Link>
              <Link href="/#features">Features</Link>
              <Link href="/login">Sign in</Link>
              <Link href="/signup">Get started</Link>
            </nav>
            <nav aria-label="Company" className="lp-foot__col">
              <p className="lp-foot__k">FoundrReach</p>
              <Link href="/#about">About</Link>
              <Link href="/privacy">Privacy</Link>
              <Link href="/privacy#contact">Contact</Link>
            </nav>
          </div>
        </footer>
      </div>
    </section>
  );
}
