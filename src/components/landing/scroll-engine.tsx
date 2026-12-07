"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { NARROW_QUERY } from "@/components/landing/breakpoints";

/**
 * Mounts the vendored scroll engine on the landing page and tears it down on
 * navigation. The engine only reads data-sc-* attributes from markup that is
 * already rendered (and hydrated), so React stays the owner of the DOM.
 *
 * Pinned acts marked data-lp-pin-optional become ordinary flow sections before
 * mounting: all of them under reduced motion (nobody scrolls through pinned
 * space holding a static frame), and those marked "narrow" on phones too.
 */
export function ScrollEngine({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let instance: ScrollCraftInstance | null = null;
    let cancelled = false;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const narrow = window.matchMedia(NARROW_QUERY).matches;
    root.querySelectorAll<HTMLElement>("[data-lp-pin-optional]").forEach((el) => {
      if (reduce || (narrow && el.dataset.lpPinOptional === "narrow")) {
        el.setAttribute("data-sc-act", "flow");
        el.removeAttribute("data-sc-span");
        el.dataset.lpUnpinned = "true";
      }
    });

    import("@/vendor/scrollcraft/scrollcraft.js")
      .then(() => {
        if (cancelled || !window.ScrollCraft) return;
        instance = window.ScrollCraft.mount(root);
        root.dataset.lpEngine = "on";
      })
      .catch((err: unknown) => {
        // The page is complete without the engine (content is visible by default); log for diagnosis.
        console.error("[landing] scroll engine failed to load", err);
        root.dataset.lpEngine = "failed";
      });

    return () => {
      cancelled = true;
      instance?.destroy();
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
