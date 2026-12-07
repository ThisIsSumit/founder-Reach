import type { Metadata } from "next";
import Link from "next/link";
import { getUser } from "@/lib/auth";
import { COMPONENT_LABELS, DEFAULT_WEIGHTS, COMPONENT_KEYS } from "@/lib/matching";
import { catalogStats } from "@/lib/showcase/catalog";
import { showcaseCases } from "@/lib/showcase/case";
import { CaseProvider } from "@/components/landing/case-context";
import { CaseSteps } from "@/components/landing/case-steps";
import { Closing } from "@/components/landing/closing";
import { EvidenceThreads } from "@/components/landing/evidence-threads";
import { FeatureRail } from "@/components/landing/feature-rail";
import { HeroScene } from "@/components/landing/hero-scene";
import { ScrollEngine } from "@/components/landing/scroll-engine";
import { SiteNav } from "@/components/landing/site-nav";
import "./landing.css";

export const metadata: Metadata = {
  title: { absolute: "FoundrReach · The right people. The right introduction." },
  description:
    "Discover Indian startup founders who align with your background, see why each one is relevant, and write personalized outreach grounded in facts.",
};

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default async function LandingPage() {
  const user = await getUser();
  const signedIn = Boolean(user);
  const cases = showcaseCases();
  const stats = catalogStats();
  const weights = COMPONENT_KEYS.map((k) => `${COMPONENT_LABELS[k].toLowerCase()} ${Math.round(DEFAULT_WEIGHTS[k] * 100)}%`);

  const faq = [
    {
      q: "How does FoundrReach work?",
      a: "You upload your resume and confirm the profile it produces. FoundrReach ranks founders from its researched catalog against that profile, explains each match, drafts a short email from facts about you and the founder, and tracks the conversation once you've sent it yourself.",
    },
    {
      q: "How are founders selected?",
      a: `The catalog is researched by hand: ${stats.startups} Indian startups and ${stats.founders} founders so far. A founder is included only when their role is confirmed on a public page. A smaller accurate catalog is the point; fictional sample records exist for demos, are labelled, and are hidden by default.`,
    },
    {
      q: "How does matching work?",
      a: `Each match is a weighted score out of 100: ${weights.join(", ")}. Every factor shows the evidence on both sides. When either side has no data for a factor it scores zero and is listed as unknown, never assumed to match.`,
    },
    {
      q: "Where does founder information come from?",
      a: `From official company pages, founders' own pages and other public sources. Every claim is stored with a verbatim quote and a link to its page, and quotes were last re-checked on ${formatDate(stats.checkedAt)}. Emails are shown only when a founder published one; addresses are never guessed.`,
    },
    {
      q: "Does the platform send emails automatically?",
      a: "No. You copy the email and send it from your own inbox. FoundrReach can send a test copy to your own address, and it marks an email as sent only when you say you sent it.",
    },
    {
      q: "Can I edit generated emails?",
      a: "Yes. Subject and body are fully editable and every save is kept as a version. Regenerating offers a new suggestion beside your text instead of replacing your edits, and a no-AI writer is always available.",
    },
  ];

  return (
    <CaseProvider cases={cases}>
      <noscript>
        <style>{`.lp [data-sc-in], .lp [data-sc-stagger] > *, .lp [data-sc-cue] { opacity: 1 !important; transform: none !important; }`}</style>
      </noscript>
      <ScrollEngine className="lp">
        <SiteNav signedIn={signedIn} />
        <main id="top">
          {/* 1 · Curiosity: layered hero scene (parallax + pointer) */}
          <section className="lp-hero" data-sc-act="flow" aria-labelledby="hero-heading">
            <div className="lp-wrap lp-hero__grid">
              <div className="lp-hero__copy">
                <h1 id="hero-heading" className="lp-display">
                  <span>The right people.</span> <span>The right introduction.</span>
                </h1>
                <p className="lp-lede">
                  Discover Indian startup founders who align with your background. Find meaningful professional connections and craft
                  personalized outreach that gets noticed.
                </p>
                <div className="lp-hero__ctas">
                  <Link href={signedIn ? "/dashboard" : "/signup"} className="lp-btn lp-btn--primary">
                    {signedIn ? "Open dashboard" : "Get started"}
                  </Link>
                  <a href="#how" className="lp-btn lp-btn--ghost">
                    See how it works
                  </a>
                </div>
              </div>
              <HeroScene field={stats.startupNames} />
            </div>
          </section>

          {/* 2 · Relief: plain flow section */}
          <section className="lp-section lp-value" data-sc-act="flow" aria-labelledby="value-heading">
            <div className="lp-wrap lp-value__grid">
              <h2 id="value-heading" className="lp-h2" data-sc-in>
                Networking shouldn&apos;t feel like cold outreach.
              </h2>
              <ol className="lp-value__list" data-sc-in data-sc-stagger="70">
                <li>
                  <h3>Discover relevant founders.</h3>
                  <p>A short list ranked against what you have actually done, not every founder with a public inbox.</p>
                </li>
                <li>
                  <h3>Find genuine common ground.</h3>
                  <p>Shared skills, industries and work, each backed by evidence on both sides. When there is nothing in common, it says so.</p>
                </li>
                <li>
                  <h3>Write personalized introductions.</h3>
                  <p>Short drafts built only from facts about you and the founder, so nothing in them is made up.</p>
                </li>
              </ol>
            </div>
          </section>

          {/* 3 · Clarity: four steps, each wiping open on the same case */}
          <section id="how" className="lp-section lp-how" aria-labelledby="how-heading">
            <div className="lp-wrap">
              <div className="lp-how__head">
                <h2 id="how-heading" className="lp-h2">
                  How it works
                </h2>
                <p className="lp-body">Four steps, shown on the sample profile you picked above.</p>
              </div>
              <CaseSteps />
            </div>
          </section>

          {/* 4 · Trust (peak): the email writes itself and cites its facts */}
          <EvidenceThreads />

          {/* 5 · Competence: lateral drawer of real product surfaces */}
          <section id="features" className="lp-feat" data-sc-act="pan" data-sc-span="3.4" aria-labelledby="features-heading">
            <div data-sc-stage className="lp-feat__stage">
              <FeatureRail />
            </div>
          </section>

          {/* 6 · Conviction: what it refuses to fake */}
          <section className="lp-section lp-diff" data-sc-act="flow" aria-labelledby="diff-heading">
            <div className="lp-wrap lp-diff__grid">
              <div>
                <h2 id="diff-heading" className="lp-h2">
                  More than finding email addresses.
                </h2>
                <dl className="lp-diff__list">
                  <div>
                    <dt>Explainable matching</dt>
                    <dd>Every score shows its factors, weights and evidence, and lists what it couldn&apos;t check.</dd>
                  </div>
                  <div>
                    <dt>Evidence-grounded personalization</dt>
                    <dd>Drafts use only facts from your profile and the founder&apos;s public record. An AI draft that strays is fixed or replaced.</dd>
                  </div>
                  <div>
                    <dt>Human-controlled outreach</dt>
                    <dd>You decide who to contact and you send every email yourself. Nothing is marked sent unless you say so.</dd>
                  </div>
                </dl>
              </div>
              <figure className="lp-ledger" data-sc-reveal="up" data-sc-reveal-at="0.1 0.42">
                <figcaption className="lp-ledger__cap">How a founder&apos;s email is labelled</figcaption>
                <ul>
                  <li>
                    <span className="lp-ledger__state lp-ledger__state--ok">Published by the founder</span>
                    <span>Shown with the page it was published on.</span>
                  </li>
                  <li>
                    <span className="lp-ledger__state lp-ledger__state--warn">Found, not confirmed</span>
                    <span>Shown with a warning to confirm before use.</span>
                  </li>
                  <li>
                    <span className="lp-ledger__state">No public email found</span>
                    <span>Lists every page that was checked, and when.</span>
                  </li>
                  <li>
                    <span className="lp-ledger__state">Not researched yet</span>
                    <span>Says so, instead of guessing.</span>
                  </li>
                </ul>
                <p className="lp-ledger__note">
                  Addresses are never guessed from name patterns. A domain that accepts mail does not prove a mailbox exists, so that alone is
                  never shown as verified.
                </p>
              </figure>
            </div>
          </section>

          {/* 7 · Ease: about + FAQ */}
          <section id="about" className="lp-section lp-about" data-sc-act="flow" aria-labelledby="about-heading">
            <div className="lp-wrap lp-about__grid">
              <div className="lp-about__intro" data-sc-in>
                <h2 id="about-heading" className="lp-h2">
                  About FoundrReach
                </h2>
                <p className="lp-body">
                  FoundrReach helps students, developers and early-career professionals in India reach the founders whose work genuinely
                  overlaps theirs, and write to them like a person rather than a mail merge.
                </p>
                <p className="lp-body">
                  It is an early prototype. Its catalog is deliberately small: {stats.startups} startups and {stats.founders} founders, every
                  claim quoted from a public page. Relevance over volume, accuracy over guesswork.
                </p>
              </div>
              <div className="lp-faq">
                <h2 className="lp-h3">Questions</h2>
                {faq.map((item) => (
                  <details key={item.q} className="lp-faq__item">
                    <summary>{item.q}</summary>
                    <p>{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          {/* 8 · Resolve: the sign-off */}
          <Closing signedIn={signedIn} />
        </main>
      </ScrollEngine>
    </CaseProvider>
  );
}
