"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { ShowcaseCase } from "@/lib/showcase/case";
import { cn } from "@/lib/utils";

type Ctx = { cases: ShowcaseCase[]; index: number; setIndex: (i: number) => void };
const CaseContext = createContext<Ctx | null>(null);

/** Holds which sample profile the visitor picked; every case-driven panel on the page reads it. */
export function CaseProvider({ cases, children }: { cases: ShowcaseCase[]; children: ReactNode }) {
  const [index, setIndex] = useState(0);
  return <CaseContext.Provider value={{ cases, index, setIndex }}>{children}</CaseContext.Provider>;
}

export function useCase(): ShowcaseCase {
  const ctx = useContext(CaseContext);
  if (!ctx) throw new Error("useCase must be used inside <CaseProvider>");
  return ctx.cases[ctx.index]!;
}

/** Segmented control for the sample profile. A radio group, so it is keyboard- and screen-reader-native. */
export function PersonaSwitch({ className }: { className?: string }) {
  const ctx = useContext(CaseContext);
  if (!ctx) return null;
  return (
    <fieldset className={cn("lp-switch", className)}>
      <legend className="lp-switch__legend">Sample profile</legend>
      <div className="lp-switch__options">
        {ctx.cases.map((c, i) => (
          <label key={c.persona.key} className="lp-switch__option" data-active={i === ctx.index || undefined}>
            <input
              type="radio"
              name="lp-persona"
              value={c.persona.key}
              checked={i === ctx.index}
              onChange={() => ctx.setIndex(i)}
              className="sr-only"
            />
            <span className="lp-switch__name">{c.persona.label}</span>
            <span className="lp-switch__role">{c.persona.role}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
