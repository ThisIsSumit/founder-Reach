"use client";

import { useCase } from "@/components/landing/case-context";
import { FounderCard } from "@/components/landing/founder-card";
import { MatchReasons } from "@/components/match/match-reasons";
import { MatchScore, CONFIDENCE_LABEL } from "@/components/match/match-score";
import { RecordBadge } from "@/components/common/record-badge";
import { SourceLink } from "@/components/common/source-link";
import { StatusBadge } from "@/components/common/status-badge";
import { EmailProvenance } from "@/components/founder/email-provenance";
import { generatorLabel } from "@/lib/email/labels";
import type { Founder } from "@/lib/types";

/**
 * Features as a lateral drawer of the real product surfaces, each showing the
 * visitor's chosen case. The engine pans the rail; each panel settles in as it
 * arrives (CSS reading the act's --sc-p).
 */
export function FeatureRail() {
  const c = useCase();
  const f = c.founder;
  const sourced = c.email.sentences.filter((s) => s.factIds.length).length;
  // Evidence the founder page lists, minus pure website confirmations (as EvidenceList does).
  const evidence = f.evidence.filter((e) => e.field !== "website").slice(0, 3);
  // Shaped for the app's EmailProvenance component, which only reads contact fields.
  const contactFounder = { ...f.contact } as unknown as Founder;

  return (
    <div className="lp-rail" data-sc-pan="0.04">
      <div className="lp-rail__lead">
        <h2 id="features-heading" className="lp-h2">
          Everything between a resume and a reply.
        </h2>
        <p className="lp-body">The panels below are the product&apos;s own components, showing {c.persona.label}&apos;s case.</p>
      </div>

      <section className="lp-panel" aria-labelledby="f-discover">
        <p className="lp-panel__k">Founder discovery</p>
        <h3 id="f-discover" className="lp-panel__h">
          A short list, not a long one.
        </h3>
        <ul className="lp-panel__filters" aria-label="Filters from the profile">
          {c.persona.preferences.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <div className="lp-panel__stack">
          {c.top.slice(0, 2).map((t) => (
            <FounderCard key={t.id} founder={t} reasons={1} />
          ))}
        </div>
      </section>

      <section className="lp-panel" aria-labelledby="f-match">
        <p className="lp-panel__k">Matching explanations</p>
        <h3 id="f-match" className="lp-panel__h">
          Why {f.name.split(" ")[0]}, in plain words.
        </h3>
        <div className="lp-panel__row">
          <MatchScore result={c.match} />
          <span className="lp-panel__note">
            {CONFIDENCE_LABEL[c.match.confidence]}: both sides had data for {Math.round(c.match.coverage * 100)}% of the weight.
          </span>
        </div>
        <MatchReasons result={c.match} max={3} className="lp-panel__reasons" />
        {c.match.missing.length ? (
          <div className="lp-panel__missing">
            <p className="lp-panel__k">Not counted, because it&apos;s unknown</p>
            <ul>
              {c.match.missing.slice(0, 2).map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <section className="lp-panel" aria-labelledby="f-profile">
        <p className="lp-panel__k">Founder profiles</p>
        <h3 id="f-profile" className="lp-panel__h">
          Sourced, or not shown.
        </h3>
        <div className="lp-panel__row">
          <span className="lp-panel__name">{f.name}</span>
          <RecordBadge type="verified" />
        </div>
        <ul className="lp-evidence">
          {evidence.map((e, i) => (
            <li key={`${e.field}-${i}`}>
              <p>{e.claim}</p>
              <SourceLink href={e.source_url} />
            </li>
          ))}
        </ul>
        <div className="lp-panel__contact">
          <EmailProvenance founder={contactFounder} />
        </div>
      </section>

      <section className="lp-panel" aria-labelledby="f-compose">
        <p className="lp-panel__k">Email composer</p>
        <h3 id="f-compose" className="lp-panel__h">
          Yours to edit, line by line.
        </h3>
        <dl className="lp-panel__dl">
          <div>
            <dt>Subject</dt>
            <dd>{c.email.subject}</dd>
          </div>
          <div>
            <dt>Written by</dt>
            <dd>{generatorLabel("template:1")}. Regenerating never overwrites your edits.</dd>
          </div>
          <div>
            <dt>Length</dt>
            <dd>{c.email.wordCount} words</dd>
          </div>
          <div>
            <dt>Grounding</dt>
            <dd>
              {sourced} of {c.email.sentences.length} sentences cite a fact
            </dd>
          </div>
        </dl>
      </section>

      <section className="lp-panel" aria-labelledby="f-track">
        <p className="lp-panel__k">Outreach tracking</p>
        <h3 id="f-track" className="lp-panel__h">
          Every conversation, one pipeline.
        </h3>
        <p className="lp-panel__note">An example of how {c.persona.label}&apos;s shortlist would sit in the pipeline.</p>
        <ul className="lp-pipe">
          {c.top.map((t, i) => (
            <li key={t.id}>
              <span className="min-w-0">
                <span className="lp-pipe__name">{t.name}</span>
                <span className="lp-pipe__co">{t.company}</span>
              </span>
              <StatusBadge status={(["draft", "shortlisted", "discovered"] as const)[i] ?? "discovered"} />
            </li>
          ))}
        </ul>
        <p className="lp-panel__note">Statuses, notes, follow-up dates and a full activity history. Test sends go only to your own inbox.</p>
      </section>

      <div className="lp-rail__end">
        <p className="lp-h3">Nothing is sent for you.</p>
        <p className="lp-body">You copy the email and send it yourself. FoundrReach only records what you tell it happened.</p>
      </div>
    </div>
  );
}
