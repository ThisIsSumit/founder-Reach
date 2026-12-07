# FoundrReach landing page: brief

**Self-authored under explicit creative delegation.** The user said: "use your
judgment on all eight, build it" (2026-12-07). There are no interview quotes.
Every answer below is an authored decision. Where AGENTS.md (the project's
binding spec) already fixes something, it is cited as a constraint, not an
opinion.

## Fixed by AGENTS.md (not open to the brief)

- The required copy: the hero headline and supporting line, the section
  headings, the FAQ questions and the final CTA.
- Navigation: logo, How it works, Features, About, Sign in, Get started.
- No pricing, testimonials, customer logos or invented statistics.
- One palette for the whole product: light neutral, deep navy and a restrained
  indigo. Editorial and calm. No purple neon and no glassmorphism.
- Prefer real application components over static mockups or stock imagery.

## The eight topics

1. **Vibe.** Calm, exact, trustworthy, warm without being cute. References:
   - a well-set annotated edition of a book, where the margin notes cite their
     sources;
   - a museum label;
   - the "show your work" column of a maths exam.
2. **Journey.** A visitor first sees one introduction about to happen: a real
   founder already matched to a sample profile they can switch. Next they learn
   why that is better than cold outreach. Then they watch the steps produce that
   match. Then they watch the email write itself, each sentence pointing at its
   source. Then they browse what the product does, see what it refuses to fake,
   get their questions answered, and finally sign the letter themselves.
3. **Energy.** Quiet hero and value section. A steady build through How it
   works. Highest intensity at the email section (a dark hard cut that holds
   longest). A lateral, browsing energy in Features. Calm again from
   Differentiation to the end.
4. **Feeling and the one moment.** Curiosity, then relief, clarity, trust (the
   peak), competence, conviction, ease and resolve. The moment to remember:
   lines drawing from each sentence of the email back to the fact it came from.
5. **Signature.** No page I know of shows its sources while it writes. Here the
   email is written in front of you and every factual sentence draws a thread
   to the fact behind it.
6. **Range.** Editorial. Restraint, measure and hairlines; dense where data
   lives. Not premium-minimal-dark, not playful.
7. **Structure.** Distinct scenes that all follow one case. It is not a
   continuous world.
8. **Assets.**
   - There is no photography and no image-generation key. The world is the
     product's own UI, rendered by its real components and computed by its real
     code.
   - The matching engine ranks the researched catalog of verified, real Indian
     startups and founders against fictional sample profiles, which are labelled
     as samples.
   - The no-AI template writer produces the email.
   - Nothing on the page is a painted fake.

## The case

Three fictional sample profiles:

| Sample profile | Background |
|---|---|
| Riya | Full-stack student. The same profile the demo account uses, so "Explore the demo" continues the story. |
| Asha | ML engineer, Indic NLP |
| Divya | Aerospace engineer, propulsion |

The visitor picks one in the hero, and the whole page follows that case.

## Grammar: "Worked case" (new)

- **Fits:** a product whose argument is a process with an output you can
  inspect.
- **Feels like:** following one case file from intake to outcome, with
  editorial annotation beside the evidence.
- **Unit:** each section is a stage of the same case, so the artifact carries
  from section to section.
- **Nav:** a sticky editorial bar of anchors, as AGENTS.md requires. The case
  switch lives in the hero scene and its state carries to the close.
- **Hero:** the case already open. Layered planes of real UI: the catalog
  field, the shortlist, the focal match card, and the evidence that links them.
- **Close:** the letter's sign-off. The visitor's own signature line holds the
  CTA.
- **Forbids:**
  - photography and video scrub;
  - painted UI (every panel is computed from real code and data);
  - kinetic character splitting, spotlight and magnet;
  - stat counters;
  - centred hero copy;
  - the feature-card grid.

**Why the defined grammars lost:**

| Grammar | Why it lost |
|---|---|
| Filmic one-shot | No footage exists, and this product's argument is inspection, not a ride. |
| Chaptered editorial | Closest kin, but it bans media above the fold, and AGENTS.md requires a product preview in the hero. |
| Live surface | It bans the marketing headline and nav that AGENTS.md requires. |
| Continuous world | No geography. |
| Typographic poster | The argument is evidence, not a sentence. |
| Gallery | It is not a range of objects. |
| Split stage | No two-sided comparison carries the whole page. |
| Rhythmic cutlist | Wrong energy for trust. |

## Feeling curve (written before the acts)

| # | Feeling | What causes it |
|---|---|---|
| 1 | Curiosity | A real founder card, matched to a person, floating in depth over the field of real startups. Switch the profile and the match changes. |
| 2 | Relief | Plain copy: no blasting lists, no guessing, you stay in charge. |
| 3 | Clarity | The four steps, each one wiping open on the same case: profile, shortlist, score breakdown, draft. |
| 4 | Trust (**peak**) | A hard cut to navy. The email writes itself one sentence at a time, and a thread draws from each factual sentence to the fact it came from. |
| 5 | Competence | A lateral drawer of the real product surfaces, for browsing. |
| 6 | Conviction | What it refuses to do: guessed emails and invented facts. |
| 7 | Ease | FAQ and About, quiet and short. |
| 8 | Resolve | The sign-off. The signature line is empty and the CTA sits on it. |

No two adjacent rows share a feeling.

**The peak:** "the email wrote itself and every sentence drew a line back to
where it got the fact." It lives in act 4 and gets the largest span on the page
(5 viewport-heights). The quieter act before it, How it works, ends in light
and plain type, so the navy cut has something to cut from.

**Tell-someone sentence:** "It's the site where the email writes itself in
front of you and every sentence draws a line back to its source."

**Authored silence:** the dark cut at the start of the peak, before the first
sentence appears, is intentional (about 0.1 of the act).

## Score (as built)

Measured at 1440x900.

| # | Beat | Act | Device | Span | Why this one |
|---|---|---|---|---|---|
| 1 | Curiosity | Hero | `flow` + `parallax` planes + pointer depth | 0.93vh | A real match already open; depth from four planes of real UI |
| 2 | Relief | Value | `flow` + `data-sc-in` stagger | 0.67vh | Short, plain copy; nothing moves much |
| 3 | Clarity | How it works | `flow` steps + `reveal` (wipe left) | 2vh | Each step opens on the same case, so it reads as one process |
| 4 | Trust (peak) | Evidence threads | `pin` + bespoke threads | **5vh** | The largest span; the hard cut to navy and the authored silence |
| 5 | Competence | Features | `pan` (lateral rail) | 3.4vh | Lateral reads as "options to browse", not argument |
| 6 | Conviction | Refusals | `flow` + `reveal` (up) ledger | 0.83vh | The four email labels, stated plainly |
| 7 | Ease | About + FAQ | `flow`, native details | 0.73vh | Quiet; nothing animates |
| 8 | Resolve | Close | `pin` (short) + `cue` greet-and-hold | 1.3vh | The page stops; the signature line waits |

Device families: flow/in, parallax, reveal, pin, pan, cue, plus the bespoke
signature. No family runs twice in a row except `flow`, which carries the
quieter beats.

## Mobile and reduced-motion direction

- **Below 900px:** the peak is not pinned, because a phone cannot hold the whole
  stage. Sentences light up as they cross a reading line at 62% of the
  viewport. A sticky strip at the bottom names the facts behind the current
  sentence. The fact column and threads are hidden.
- **Reduced motion:** every pinned act becomes an ordinary section. Parallax
  stops and the email is shown complete, with all threads drawn as a static
  diagram.
- **No JavaScript:** all content is visible and the tally shows.
