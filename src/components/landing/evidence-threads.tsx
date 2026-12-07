"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useCase } from "@/components/landing/case-context";
import { NARROW_QUERY } from "@/components/landing/breakpoints";
import { generatorLabel } from "@/lib/email/labels";
import type { EmailFact } from "@/lib/email";
import { hostname } from "@/lib/text";

/**
 * The page's peak and signature move. The email for the chosen case writes
 * itself one sentence at a time as the reader scrolls, and each factual
 * sentence draws a thread back to the fact(s) it restates. Sentences with no
 * thread are the generator's fixed wording and are labelled as such.
 *
 * Progress is read from this act's own position; every per-frame write goes
 * straight to the DOM (data attributes and stroke offsets), never through React
 * state, so scrolling does not re-render.
 */

const START = 0.1; // authored silence: the dark cut holds before the first sentence
const END = 0.84;
const GROUPS: { kind: EmailFact["kind"][]; title: string }[] = [
  { kind: ["user"], title: "From the profile" },
  { kind: ["founder", "company"], title: "From public sources" },
  { kind: ["match"], title: "Common ground found by matching" },
];

type Path = { s: number; fact: string; d: string };
const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Common-ground facts carry their raw evidence in parentheses; the reason sentence alone reads better here. */
const displayText = (f: EmailFact) => (f.kind === "match" ? f.text.replace(/\s*\(you: .*\)$/, "") : f.text);

export function EvidenceThreads() {
  const c = useCase();
  const actRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const letterRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [paths, setPaths] = useState<Path[]>([]);
  const [active, setActive] = useState(-1);
  const activeRef = useRef(-1);

  const sentences = c.email.sentences;
  const factById = useMemo(() => new Map(c.facts.map((f) => [f.id, f])), [c.facts]);
  const sourced = sentences.filter((s) => s.factIds.length > 0).length;
  const fixed = sentences.length - sourced;
  const paragraphs = useMemo(() => {
    const out: { s: (typeof sentences)[number]; i: number }[][] = [];
    sentences.forEach((s, i) => {
      (out[s.paragraph] ??= []).push({ s, i });
    });
    return out.filter(Boolean);
  }, [sentences]);

  // Geometry: one curve per (sentence, fact) pair, from the letter's left edge to the fact's right edge.
  const measure = useCallback(() => {
    const stage = stageRef.current;
    const letter = letterRef.current;
    if (!stage || !letter) return;
    if (window.matchMedia(NARROW_QUERY).matches) {
      setPaths([]);
      return;
    }
    const sr = stage.getBoundingClientRect();
    const lr = letter.getBoundingClientRect();
    const out: Path[] = [];
    sentences.forEach((s, i) => {
      const span = stage.querySelector<HTMLElement>(`[data-lp-s="${i}"]`);
      const line = span?.getClientRects()[0];
      if (!line) return;
      const ax = lr.left - sr.left - 14;
      const ay = line.top - sr.top + line.height / 2;
      for (const id of s.factIds) {
        const el = stage.querySelector<HTMLElement>(`[data-lp-fact="${id}"]`);
        if (!el) continue;
        const fr = el.getBoundingClientRect();
        const bx = fr.right - sr.left + 8;
        const by = fr.top - sr.top + fr.height / 2;
        const dx = Math.max(40, (ax - bx) * 0.5);
        out.push({ s: i, fact: id, d: `M ${ax.toFixed(1)} ${ay.toFixed(1)} C ${(ax - dx).toFixed(1)} ${ay.toFixed(1)}, ${(bx + dx).toFixed(1)} ${by.toFixed(1)}, ${bx.toFixed(1)} ${by.toFixed(1)}` });
      }
    });
    setPaths(out);
  }, [sentences]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    // ResizeObserver reports once on observe(), which takes the first measurement.
    const ro = new ResizeObserver(() => measure());
    ro.observe(stage);
    return () => ro.disconnect();
  }, [measure]);

  // Scroll → states. Runs in rAF, writes to the DOM directly.
  useEffect(() => {
    const act = actRef.current;
    const stage = stageRef.current;
    if (!act || !stage) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Below 900px the act is not pinned (see ScrollEngine): sentences advance as
    // they cross a reading line instead, so a phone never has to fit the whole stage.
    const narrow = window.matchMedia(NARROW_QUERY).matches;
    const n = sentences.length;
    const slot = (END - START) / n;
    let frame = 0;
    const spans = () => Array.from({ length: n }, (_, i) => stage.querySelector<HTMLElement>(`[data-lp-s="${i}"]`));

    /** Per-sentence progress: <0 pending, 0..1 active, >1 done. */
    const locals = (): { local: number[]; done: boolean } => {
      if (still) return { local: Array(n).fill(2), done: true };
      if (narrow) {
        const line = window.innerHeight * 0.62;
        const tops = spans().map((el) => el?.getBoundingClientRect().top ?? Infinity);
        const current = tops.reduce((acc, t, i) => (t < line ? i : acc), -1);
        return { local: tops.map((_, i) => (i < current ? 2 : i === current ? 0.6 : -1)), done: (tops[n - 1] ?? Infinity) < line * 0.55 };
      }
      const r = act.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - window.innerHeight));
      return { local: Array.from({ length: n }, (_, i) => (p - START - i * slot) / slot), done: p >= END + 0.02 };
    };

    const apply = () => {
      frame = 0;
      const { local: all, done } = locals();
      let current = -1;
      const lit = new Set<string>();
      const used = new Set<string>();
      for (let i = 0; i < n; i++) {
        const local = all[i]!;
        const state = local < 0 ? "pending" : local < 1 ? "active" : "done";
        if (state === "active") current = i;
        const el = stage.querySelector<HTMLElement>(`[data-lp-s="${i}"]`);
        if (el && el.dataset.state !== state) el.dataset.state = state;
        const draw = state === "pending" ? 0 : state === "done" ? 1 : clamp((local - 0.18) / 0.55);
        for (const id of sentences[i]!.factIds) {
          if (state === "active" && draw > 0) lit.add(id);
          if (state === "done") used.add(id);
        }
        svgRef.current?.querySelectorAll<SVGPathElement>(`[data-s="${i}"]`).forEach((path) => {
          path.style.strokeDashoffset = String(1 - draw);
          path.dataset.state = state;
        });
      }
      stage.querySelectorAll<HTMLElement>("[data-lp-fact]").forEach((el) => {
        const id = el.dataset.lpFact!;
        const state = lit.has(id) ? "lit" : used.has(id) ? "used" : "idle";
        if (el.dataset.state !== state) el.dataset.state = state;
      });
      stage.dataset.done = done ? "true" : "false";
      if (current !== activeRef.current) {
        activeRef.current = current;
        setActive(current);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sentences, paths]);

  const activeFacts = active >= 0 ? sentences[active]!.factIds.map((id) => factById.get(id)).filter((f): f is EmailFact => Boolean(f)) : [];

  return (
    <section
      ref={actRef}
      id="evidence"
      aria-labelledby="evidence-heading"
      className="lp-peak"
      data-sc-act="pin"
      data-sc-span="5"
      data-lp-pin-optional="narrow"
    >
      <div ref={stageRef} data-sc-stage className="lp-peak__stage">
        <svg ref={svgRef} className="lp-threads" aria-hidden>
          {paths.map((p) => (
            <path key={`${p.s}-${p.fact}`} d={p.d} data-s={p.s} pathLength={1} />
          ))}
        </svg>

        <div className="lp-wrap lp-peak__grid">
          <aside className="lp-facts" aria-label="Facts the email uses">
            {GROUPS.map((g) => {
              const items = c.facts.filter((f) => g.kind.includes(f.kind));
              if (!items.length) return null;
              return (
                <div key={g.title} className="lp-facts__group">
                  <h3 className="lp-facts__title">{g.title}</h3>
                  <ul>
                    {items.map((f) => (
                      <li key={f.id} data-lp-fact={f.id} className="lp-fact">
                        <span className="lp-fact__id">{f.id}</span>
                        <span className="lp-fact__text">{displayText(f)}</span>
                        {f.source_url ? <span className="lp-fact__src">{hostname(f.source_url)}</span> : null}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </aside>

          <div className="lp-peak__main">
            <h2 id="evidence-heading" className="lp-peak__h">
              Every sentence shows where it came from.
            </h2>
            <p className="lp-peak__lede">
              The draft for {c.persona.fullName} to {c.founder.name}, written by FoundrReach&apos;s {generatorLabel("template:1")}. Each line
              points to the fact it restates.
            </p>
            <div ref={letterRef} className="lp-letter">
              <p className="lp-letter__subject">
                <span className="lp-letter__k">Subject</span> {c.email.subject}
              </p>
              {paragraphs.map((para, pi) => (
                <p key={pi} className="lp-letter__p">
                  {para.map(({ s, i }) => (
                    <span key={i}>
                      <span data-lp-s={i} data-fixed={s.factIds.length === 0 || undefined} className="lp-s">
                        {s.text}
                        {s.factIds.length ? (
                          <sup className="lp-s__ids">
                            <span className="sr-only"> (source: </span>
                            {s.factIds.join(" ")}
                            <span className="sr-only">)</span>
                          </sup>
                        ) : (
                          <span className="lp-s__fixed">fixed wording</span>
                        )}
                      </span>{" "}
                    </span>
                  ))}
                </p>
              ))}
            </div>
            <div className="lp-peak__source" aria-live="polite">
              {activeFacts.length ? (
                activeFacts.map((f) => (
                  <p key={f.id}>
                    <span className="lp-fact__id">{f.id}</span> {displayText(f)}
                  </p>
                ))
              ) : active >= 0 ? (
                <p>Fixed wording: the polite ask. It makes no claim, so it needs no source.</p>
              ) : null}
            </div>
            <p className="lp-peak__tally">
              {sourced} of {sentences.length} sentences restate a fact you can check. {fixed} {fixed === 1 ? "is" : "are"} fixed wording that
              makes no claim. With an AI provider switched on, drafts are checked against the same facts.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
