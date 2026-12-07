"use client";

import { useCase } from "@/components/landing/case-context";
import { MatchScore } from "@/components/match/match-score";
import { StatusBadge } from "@/components/common/status-badge";
import type { ShowcaseCase } from "@/lib/showcase/case";

const STEPS = [
  {
    n: "01",
    title: "Build your profile.",
    body: "Upload your resume. FoundrReach extracts your education, experience, projects and skills, and you correct anything it got wrong. Nothing is added that you didn't write.",
  },
  {
    n: "02",
    title: "Discover founders.",
    body: "Browse a researched catalog of Indian startups and their founders, filtered by industry, stage and city, ranked against your profile.",
  },
  {
    n: "03",
    title: "Find your connection.",
    body: "Every match is a weighted, explainable score. You see which factors counted, the evidence on both sides, and what's unknown.",
  },
  {
    n: "04",
    title: "Start conversations.",
    body: "Draft a short email built only from facts about you and the founder, edit it, and track it from draft to reply. You send it yourself.",
  },
] as const;

function ProfileSheet({ c }: { c: ShowcaseCase }) {
  const p = c.persona;
  return (
    <div className="lp-art lp-art--profile">
      <p className="lp-art__kicker">Sample profile</p>
      <p className="lp-art__title">{p.fullName}</p>
      <p className="lp-art__sub">{p.headline}</p>
      <ul className="lp-tags" aria-label="Skills">
        {p.skills.slice(0, 7).map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <dl className="lp-art__rows">
        {p.experience ? (
          <div>
            <dt>Experience</dt>
            <dd>{p.experience}</dd>
          </div>
        ) : null}
        {p.project ? (
          <div>
            <dt>Project</dt>
            <dd>{p.project}</dd>
          </div>
        ) : null}
        <div>
          <dt>Looking for</dt>
          <dd>{p.preferences.join(", ")}</dd>
        </div>
      </dl>
    </div>
  );
}

function Shortlist({ c }: { c: ShowcaseCase }) {
  return (
    <div className="lp-art">
      <p className="lp-art__kicker">Ranked for {c.persona.label}</p>
      <ol className="lp-list">
        {c.top.map((f) => (
          <li key={f.id}>
            <div className="min-w-0">
              <p className="lp-list__name">{f.name}</p>
              <p className="lp-list__sub">
                {f.designation}, {f.company} · {f.industry}
              </p>
            </div>
            <MatchScore result={f} />
          </li>
        ))}
      </ol>
    </div>
  );
}

function Breakdown({ c }: { c: ShowcaseCase }) {
  return (
    <div className="lp-art">
      <p className="lp-art__kicker">
        {c.founder.name} · {c.match.score} / 100
      </p>
      <ul className="lp-bars">
        {c.match.components.map((k) => (
          <li key={k.key} data-status={k.status}>
            <span className="lp-bars__label">
              {k.label} <span className="lp-bars__w">{Math.round(k.weight * 100)}%</span>
            </span>
            <span className="lp-bars__track" aria-hidden>
              <span className="lp-bars__fill" style={{ ["--v" as string]: `${k.score}%` }} />
            </span>
            <span className="lp-bars__pts">
              {k.status === "scored" ? `+${Number.isInteger(k.contribution) ? k.contribution : k.contribution.toFixed(1)}` : "no data"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function DraftPeek({ c }: { c: ShowcaseCase }) {
  const firstLines = c.email.sentences.filter((s) => s.paragraph === 1).slice(0, 2);
  return (
    <div className="lp-art">
      <div className="lp-art__bar">
        <p className="lp-art__kicker">Draft v1 · to {c.founder.name}</p>
        <StatusBadge status="draft" />
      </div>
      <p className="lp-art__title lp-art__title--sm">{c.email.subject}</p>
      <p className="lp-art__body">
        {c.email.sentences[0]?.text} {firstLines.map((s) => s.text).join(" ")}
      </p>
    </div>
  );
}

const ARTS = [ProfileSheet, Shortlist, Breakdown, DraftPeek];

/** The four steps, each opening on the same case the visitor picked in the hero. */
export function CaseSteps() {
  const c = useCase();
  return (
    <ol className="lp-steps">
      {STEPS.map((s, i) => {
        const Art = ARTS[i]!;
        return (
          <li key={s.n} className="lp-step" data-sc-act="flow">
            <div className="lp-step__copy">
              <span className="lp-step__n" aria-hidden>
                {s.n}
              </span>
              <h3 className="lp-step__title">
                <span className="sr-only">Step {i + 1}: </span>
                {s.title}
              </h3>
              <p className="lp-step__body">{s.body}</p>
            </div>
            <figure className="lp-step__art" data-sc-reveal="left" data-sc-reveal-at="0.04 0.28">
              <Art key={c.persona.key} c={c} />
            </figure>
          </li>
        );
      })}
    </ol>
  );
}
