"use client";

import { useEffect, useRef } from "react";
import { FounderCard } from "@/components/landing/founder-card";
import { PersonaSwitch, useCase } from "@/components/landing/case-context";

/**
 * The hero's layered scene, built from real data:
 *   far    the field of verified startups in the catalog (smallest movement, softest)
 *   mid    the next two founders on this profile's shortlist
 *   focal  the best match, as the Discover page shows it
 *   near   the two pieces of evidence that link profile and founder (largest movement)
 * Scroll depth comes from the engine (data-sc-parallax on each plane, written to
 * `transform`). Pointer depth is page code written to the CSS `translate`
 * property on an inner wrapper, so the two never fight over one property.
 */
export function HeroScene({ field }: { field: string[] }) {
  const c = useCase();
  const ref = useRef<HTMLDivElement>(null);
  const [first, second, third] = c.top;
  // Two pieces of evidence: the strongest reason's profile side, and a catalog
  // side that names a field (industry or tag) rather than a description keyword.
  const you = c.match.reasons[0]?.evidence.you;
  const them = (c.match.reasons.find((r) => !/in its description/.test(r.evidence.them)) ?? c.match.reasons[0])?.evidence.them;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || still.matches) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * 2 - 1;
        const y = ((e.clientY - r.top) / r.height) * 2 - 1;
        el.style.setProperty("--lp-mx", Math.max(-1, Math.min(1, x)).toFixed(3));
        el.style.setProperty("--lp-my", Math.max(-1, Math.min(1, y)).toFixed(3));
      });
    };
    const onLeave = () => {
      el.style.setProperty("--lp-mx", "0");
      el.style.setProperty("--lp-my", "0");
    };
    const host = el.closest("section") ?? el;
    host.addEventListener("pointermove", onMove as EventListener);
    host.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      host.removeEventListener("pointermove", onMove as EventListener);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div className="lp-hero__visual">
      <PersonaSwitch className="lp-hero__switch" />
      <div ref={ref} className="lp-scene" aria-label={`Best match for the sample profile ${c.persona.fullName}`} role="group">
        <div className="lp-scene__glow" aria-hidden />
        <div className="lp-plane lp-plane--far" data-sc-parallax="1.6" aria-hidden>
          <div className="lp-depth" style={{ ["--d" as string]: "4px" }}>
            <ul className="lp-field">
              {field.map((name) => (
                <li key={name} data-on={c.top.some((t) => t.company === name) || undefined}>
                  {name}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="lp-plane lp-plane--mid" data-sc-parallax="0.8" aria-hidden>
          <div className="lp-depth" style={{ ["--d" as string]: "9px" }}>
            {second ? <FounderCard key={`${c.persona.key}-2`} founder={second} compact className="lp-scene__card lp-scene__card--b" /> : null}
            {third ? <FounderCard key={`${c.persona.key}-3`} founder={third} compact className="lp-scene__card lp-scene__card--c" /> : null}
          </div>
        </div>
        <div className="lp-plane lp-plane--focal" data-sc-parallax="0">
          <div className="lp-depth" style={{ ["--d" as string]: "16px" }}>
            {first ? <FounderCard key={`${c.persona.key}-1`} founder={first} className="lp-scene__card lp-scene__card--a" /> : null}
          </div>
        </div>
        {you && them ? (
          <div className="lp-plane lp-plane--near" data-sc-parallax="-1.3">
            <div className="lp-depth" style={{ ["--d" as string]: "26px" }}>
              <p key={`${c.persona.key}-you`} className="lp-chip lp-chip--you">
                <span className="lp-chip__label">From {c.persona.label}&apos;s profile</span>
                <span className="lp-chip__value">{you}</span>
              </p>
              <p key={`${c.persona.key}-them`} className="lp-chip lp-chip--them">
                <span className="lp-chip__label">From {first?.company ?? "the company"}&apos;s public record</span>
                <span className="lp-chip__value">{them}</span>
              </p>
            </div>
          </div>
        ) : null}
      </div>
      <p className="lp-hero__caption">
        Real founders and public sources. {c.persona.fullName} is a fictional sample profile; the score is computed by the same matching
        engine you get.
      </p>
    </div>
  );
}
