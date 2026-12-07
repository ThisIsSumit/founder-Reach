# FoundrReach

FoundrReach helps Indian students and early-career professionals find startup founders who match their background. It also helps them write short, grounded cold emails and track the outreach that follows.

Three rules shape the product:

- **Provenance over volume.** Every founder record carries at least one public source URL. An email address can only exist alongside the page it was published on, and the database enforces this.
- **Explainable recommendations.** Match scores will show their signals, weights and evidence. Nothing is ranked without an explanation.
- **No fake success states.** FoundrReach never emails founders. A "Sent" status must record how the email was sent (`simulated`, `manual_external` or `test_to_self`), and the database rejects an unlabelled send.

## Stack

Next.js 16 (App Router), TypeScript, Tailwind CSS v4, shadcn/ui (Radix), Supabase (Postgres, Auth and Storage) and React Hook Form with Zod. The app also uses Recharts for charts, unpdf for PDF text extraction, and Vitest for unit tests.

## Run it locally

FoundrReach has two parts:

- **The database**: Supabase (Postgres, Auth, Storage and a local email inbox). Locally it runs in **Docker**, started by the Supabase CLI. You can use a Supabase Cloud project instead; see [Use Supabase Cloud](#use-supabase-cloud-instead-of-local).
- **The web app**: Next.js. Run it with Node (**option A**, best for development) or as a **Docker container** (**option B**, the production build).

### Prerequisites

| Tool | Version | Why |
| --- | --- | --- |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or Docker Engine on Linux) | recent | Runs local Supabase, and the app container in option B. It must be **running** before you start. |
| [Node.js](https://nodejs.org/) | 22+ | Runs the Supabase CLI, the setup scripts and option A |
| [pnpm](https://pnpm.io/installation) | 10+ | `corepack enable` installs the version pinned in `package.json` |

The Supabase CLI is a dev dependency, so `pnpm install` installs it. Nothing global is needed.

### Step 1: start the database (both options)

```bash
git clone https://github.com/ThisIsSumit/founder-Reach.git
cd founder-Reach
pnpm install
pnpm db:start          # starts Supabase in Docker; the first run downloads images (a few minutes)
pnpm exec supabase status   # prints the URLs and keys used below
```

`pnpm db:start` skips Supabase services the app does not use (realtime, edge functions, analytics, image proxy and the connection pooler). That keeps it lighter.

Then create `.env.local` from the template and fill in the two keys from `supabase status`:

```bash
cp .env.example .env.local
```

| In `.env.local` | Value from `supabase status` |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | "API URL", normally `http://127.0.0.1:54321` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | "Publishable key" (`sb_publishable_…`) |
| `SUPABASE_SERVICE_ROLE_KEY` | "Secret key" (`sb_secret_…`) |
| `DEMO_USER_PASSWORD` | Any password of 8+ characters; the seed script creates the demo account with it |

Load the schema and data:

```bash
pnpm db:reset          # migrations, fictional sample catalog, the researched catalog, and the demo account
```

The AI settings are optional. `AI_PROVIDER=template` runs the app with no AI at all. For AI drafts, use `gemini` with a `GEMINI_API_KEY` (from <https://aistudio.google.com/apikey>), or `ollama` with a local model.

### Option A: run the app with Node (development)

```bash
pnpm dev               # http://localhost:3000
```

Open <http://localhost:3000>, choose **Sign in**, then **Explore the demo account**. The demo account has a fictional sample profile, and **Settings → Reset demo data** restores it.

### Option B: run the app in Docker

This builds the production image from the [Dockerfile](Dockerfile) and runs it with [docker-compose.yml](docker-compose.yml). Do Step 1 first: the database stays outside the container.

```bash
cp .env.docker.example .env.docker
# Fill in NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY and DEMO_USER_PASSWORD
# (the same values as in .env.local)
pnpm docker:up         # = docker compose --env-file .env.docker up --build
```

Open <http://localhost:3000>. To stop it, press `Ctrl+C` or run `pnpm docker:down`. To run it in the background, use `docker compose --env-file .env.docker up --build -d`.

Use Docker's own address for anything running on your machine. **Inside a container, `127.0.0.1` means the container itself**, not your machine, so the container reaches your machine at `host.docker.internal` instead. `.env.docker.example` is already set up for this:

| Setting | Used by | Value for local Supabase |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | your browser | `http://127.0.0.1:54321` |
| `SUPABASE_INTERNAL_URL` | the server in the container | `http://host.docker.internal:54321` |
| `MAILPIT_URL` | the server, for test sends | `http://host.docker.internal:54324` |
| `OLLAMA_BASE_URL` | the server, if `AI_PROVIDER=ollama` | `http://host.docker.internal:11434` |

The server keeps the browser's login cookie name even when it uses `SUPABASE_INTERNAL_URL`, so sessions work across both addresses ([src/lib/supabase/cookie-name.ts](src/lib/supabase/cookie-name.ts)).

How the build handles settings:

- **`NEXT_PUBLIC_*` values are compiled into the browser code.** After changing them, rebuild with `pnpm docker:up`, since it always runs `--build`. They are public by design: a URL, the publishable key and the site URL.
- **Secrets are only passed at runtime**, from `.env.docker` via `env_file`. The image contains no `.env` files and no keys; [.dockerignore](.dockerignore) keeps them out of the build.
- The image uses Next.js [standalone output](https://nextjs.org/docs/app/api-reference/config/next-config-js/output): about 270 MB, running as the non-root `node` user. `next.config.ts` turns standalone on only when `NEXT_OUTPUT=standalone`, which the Dockerfile sets, so `pnpm build` / `pnpm start` and Vercel are unaffected.
- To use a different port on your machine, run `APP_PORT=8080 pnpm docker:up` and set `NEXT_PUBLIC_SITE_URL=http://localhost:8080`.

The setup scripts (`pnpm db:reset`, `pnpm db:seed`, `pnpm catalog:import`, `pnpm test:db`) run on your machine with Node. They are not part of the image.

### Local URLs

| What | URL |
| --- | --- |
| The app | <http://localhost:3000> |
| Supabase Studio (database browser) | <http://127.0.0.1:54323> |
| Mailpit (inbox for auth emails and test sends; nothing leaves your machine) | <http://127.0.0.1:54324> |
| Supabase API | <http://127.0.0.1:54321> |
| Postgres | `postgresql://postgres:postgres@127.0.0.1:54322/postgres` |

### Everyday commands

```bash
pnpm db:start             # start the database containers
pnpm exec supabase stop   # stop them (data is kept in Docker volumes)
pnpm db:reset             # wipe and rebuild the local database from migrations and seed data
pnpm exec supabase stop --no-backup   # stop and DELETE all local data
```

### Troubleshooting

- **`Cannot connect to the Docker daemon` or `docker: command not found`.** Start Docker Desktop and wait until it says it is running, then retry.
- **Windows: `pnpm db:start` fails with "bind: An attempt was made to access a socket in a way forbidden by its access permissions".** Windows NAT (WinNAT, used by Hyper-V and WSL) reserves blocks of TCP ports at boot, and the block can cover Supabase's 54321–54327. Check with `netsh interface ipv4 show excludedportrange protocol=tcp`. Fix it from an administrator terminal: `net stop winnat`, then `pnpm db:start`, then `net start winnat`. Alternatively, change the ports in [supabase/config.jsonc](supabase/config.jsonc) and use the new ones in your env file.
- **`port is already allocated`.** Another Supabase project or app is using the port. Stop it (`pnpm exec supabase stop --project-id <other>`) or change ports as above. For the app container, set `APP_PORT`.
- **The app container shows errors or you are always signed out.** Check that `SUPABASE_INTERNAL_URL` is set in `.env.docker` (local Supabase only). Also check that `NEXT_PUBLIC_SUPABASE_URL` is the address your *browser* uses, then rebuild.
- **Test sends fail in the container with "Could not reach Mailpit".** `MAILPIT_URL` must be `http://host.docker.internal:54324` in `.env.docker`, not `127.0.0.1`.
- **On Linux, `host.docker.internal` does not resolve.** It is mapped by `extra_hosts: host-gateway` in `docker-compose.yml`, which needs Docker Engine 20.10 or later.
- **`next build` complains that `NODE_ENV` is non-standard.** Remove `NODE_ENV` from your shell environment.

## Use Supabase Cloud instead of local

1. Create a project at <https://supabase.com>. Pick the region closest to where the app will run.
2. Link it and push the schema:
   ```bash
   pnpm exec supabase login
   pnpm exec supabase link --project-ref <project-ref>
   pnpm exec supabase db push --remote                  # all migrations, including the private "resumes" bucket
   pnpm exec supabase db push --remote --include-seed   # optional: fictional sample records the demo pipeline uses
   ```
3. Put the project's URL, publishable key and secret key (Project Settings → API) in `.env.local`, or in `.env.docker` without `SUPABASE_INTERNAL_URL`. Then load the data:
   ```bash
   pnpm catalog:import && pnpm db:seed
   pnpm test:db          # optional: 44 security checks against the project
   ```
4. In Supabase, open **Authentication → URL Configuration**. Set the Site URL to where the app runs, and add `<site>/auth/confirm` as a redirect URL. Supabase's built-in auth emails are rate-limited to a few per hour. For real use, set up your own email server under **Authentication → SMTP**, or turn off "Confirm email" for a demo.

Mailpit only exists locally. With a cloud project, set `EMAIL_PROVIDER=resend` (with `RESEND_API_KEY`) or `none`. Resend only sends from a domain you have verified there. Until then, use `onboarding@resend.dev`, which only delivers to the Resend account owner's address.

## Deploy

- **Vercel (recommended for Next.js).** Import the GitHub repo and add every variable from `.env.example` with your cloud values. Leave `SUPABASE_INTERNAL_URL`, `MAILPIT_URL` and `OLLAMA_*` unset. Set `NEXT_PUBLIC_SITE_URL` to the deployed URL. Under Settings → Functions, put the function region next to your Supabase region; each page makes several database queries, so distance adds up.
- **Any Docker host.** Build with the `NEXT_PUBLIC_*` build args and run the image with the server variables at runtime. It is the same image as option B, without `SUPABASE_INTERNAL_URL`.

## Environment variables

See [.env.example](.env.example) (Node) and [.env.docker.example](.env.docker.example) (Docker).

`SUPABASE_SERVICE_ROLE_KEY`, `DEMO_USER_*`, `GEMINI_API_KEY` and `RESEND_API_KEY` are server-only. They are read through [src/lib/server-env.ts](src/lib/server-env.ts), which imports `server-only`, so the build fails if client code imports them.

`SUPABASE_INTERNAL_URL` is optional. Set it only when the server must reach Supabase at a different address from the browser, as in Docker with local Supabase.

`CONTACT_EMAIL` is optional. If set, it is published as the contact address on [/privacy](<src/app/(marketing)/privacy/page.tsx>). If unset, the page says no contact address is published.

## Scripts

| Script | What it does |
| --- | --- |
| `pnpm dev` | Next.js dev server |
| `pnpm docker:up` | Build and run the app container (`docker compose --env-file .env.docker up --build`) |
| `pnpm docker:down` | Stop and remove the app container |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm lint` | ESLint |
| `pnpm test` | Vitest unit tests (validation, resume parser on real PDF fixtures, grounding, merge, AI provider with mocks, catalog dataset rules, the evidence matcher, the matching engine against four contrasting profiles and the real catalog, email generation (template, grounding guard, AI path with a mock provider), the test-send mail providers with mocked HTTP, and the landing page's showcase data (verified-only catalog, sample-profile flags, sentence attribution) and the Supabase cookie-name rule) |
| `pnpm test:db` | Security checks against the database in `.env.local` (local or cloud): RLS, column grants, CHECK constraints, storage policies, send-log and activity integrity (creates and deletes two throwaway users) |
| `pnpm db:start` | Start local Supabase (unused services excluded) |
| `pnpm db:reset` | Recreate the DB from migrations and the sample seed, import the researched catalog, then create or refresh the demo user |
| `pnpm catalog:verify` | Re-fetch every source page in `data/catalog/startups.json` and check each quoted excerpt and profile link is still there. Writes `data/catalog/verification.json` |
| `pnpm catalog:import` | Upsert the researched catalog, storing only evidence that passed verification (idempotent, never deletes) |
| `pnpm db:seed` | Create or refresh only the demo user and its sample pipeline |
| `pnpm db:types` | Regenerate `src/types/database.ts` from the local schema |

## Project structure

```text
src/
  app/
    (marketing)/          landing page (page.tsx, landing.css) and /privacy
    (auth)/               login, signup
    (onboarding)/         4-step profile setup
    (app)/                authenticated shell (sidebar) + dashboard, discover,
                          founders/[id], compose, pipeline, profile, settings
  components/             ui/ (shadcn), layout/, common/, discover/, founder/,
                          email/, pipeline/, profile/, analytics/, onboarding/,
                          landing/ (hero scene, steps, evidence threads, feature rail)
  lib/
    supabase/             server / browser / admin clients
    data/                 server-only queries (catalog, outreach, dashboard)
    validation/           Zod schemas shared by forms and server actions
    demo/                 demo account content (shared by seed + reset)
    ai/                   provider abstraction: Gemini (default) and Ollama clients, zod-validated JSON, health check
    resume/               PDF text extraction, rules parser, grounding filter, optional AI pass, profile merge
    matching/             deterministic weighted matching engine (pure: types, weights, vocabulary, scorers)
    email/                fact sheet, no-AI template generator, grounding guard, AI generator (pure)
    mail/                 test-send-to-self providers: Mailpit (local sandbox), Resend
    showcase/             landing-page data: verified catalog view, sample profiles, worked cases
  vendor/scrollcraft/     scroll engine for the landing page (vendored, MIT, unmodified)
  server/actions/         all mutations: auth, profile, outreach, drafts, generate, send, demo
  app/auth/confirm/       email-confirmation link handler (PKCE code or token_hash)
  proxy.ts                session refresh + optimistic auth redirect
supabase/
  migrations/             0100 schema, constraints, indexes, triggers · 0200 RLS, grants, storage policies
                          · 0300 resume parse columns + constraints
                          · 0400 email_status 'unknown' · 0500 catalog evidence + contact provenance
                          · 0600 matches (per-user score snapshots, RLS)
                          · 0700 server-only send log + email_sent activity, follow-up events
  seed.sql                FICTIONAL sample catalog (record_type = 'sample')
data/catalog/
  startups.json           researched catalog: every fact carries {claim, source_url, verbatim excerpt}
  verification.json       output of pnpm catalog:verify (which excerpts were re-found, and when)
scripts/catalog-*.ts      verify + import the researched catalog
scripts/seed-demo.ts      demo user + sample pipeline
scripts/test-db.ts        database security checks (pnpm test:db)
scripts/parse-resume.ts   debug: npx tsx scripts/parse-resume.ts file.pdf
tests/unit/               Vitest
tests/fixtures/resumes/   FICTIONAL sample resumes (HTML source + generated PDF)
Dockerfile                production image (Next.js standalone server)
docker-compose.yml        runs the app container against local or cloud Supabase
```

## Security model

- **Authorization is checked twice.** `proxy.ts` redirects unauthenticated requests as an optimisation. Every page and server action then calls `requireUser()` / `requireProfile()` itself.
- **Row-level security is on for every table.**
  - Users can read and write only their own profile, outreach, drafts, sends and activity.
  - The startup/founder catalog is read-only for signed-in users and invisible to anonymous users.
  - `profiles.is_demo` cannot be changed by users (column-level grants).
  - Resumes live in a private `resumes` bucket under `{user_id}/…`.
- **Constraints protect data integrity.**
  - A founder email requires an email source URL.
  - `verified_public` requires both the email and its source.
  - Every founder needs at least one source URL.
  - A LinkedIn or personal-website URL requires the page that links to it.
  - "No public email" (`not_available`) requires the date and the list of pages that were checked; `unknown` means not checked.
  - One founder name per startup.
  - Sent, replied and follow-up statuses require a `sent_via` label.
- **Send records can't be forged.** Only the server (service role) can write `email_sends` or an `email_sent` activity event, and only after the mail provider confirmed delivery. Users can log other activity only against their own outreach.
- **Uploads are checked server-side:** PDF magic bytes, a 5 MB limit, and rejection of image-only PDFs.

## Resume parsing

1. **Extract.** The server checks the PDF's magic bytes and the 5 MB limit, then extracts text with `unpdf`. Image-only PDFs (under 50 characters of text) are rejected with a clear message. The file is stored privately at `resumes/{user_id}/resume.pdf`.
2. **Parse with rules.** A deterministic parser finds the section headings and extracts:
   - contact details;
   - education, including degree, field, dates and grade;
   - experience, including role, company, dates and summary;
   - projects, including tech and link;
   - skills, achievements and interests.

   Every value keeps the resume line it came from as evidence.
3. **Ground.** `enforceGrounding` discards any value whose text doesn't appear verbatim in the resume, ignoring case, spacing and punctuation. This is the guarantee that nothing is invented.
4. **Optional AI pass.** This runs only if an AI provider is configured: Gemini via `GEMINI_API_KEY`, or a local Ollama model. Email addresses and phone numbers are removed from the text before it is sent. The model may fill sections the rules left empty. Its output is zod-validated and then grounded the same way, and it never overwrites rule results. Items it found are badged "AI".
5. **Review.** The parse is stored in `profiles.resume_parsed`, and nothing is applied to the profile automatically. The user ticks items, with the source line visible for each, and the server re-reads the stored parse. The client sends only the selected keys.
   - Contact fields are replaced only when ticked. A field the user already filled is not pre-ticked and shows "Replaces …".
   - Lists are appended with de-duplication and are never deleted.
6. **Provenance.** `profiles.field_sources` records `resume` or `user` per field, shown as "From resume" or "Edited by you" in the profile forms. A field flips to `user` only when its value actually changes.

Removing the resume deletes the file, the extracted text and the parse. Fields already applied to the profile are kept.

## AI provider

Set `AI_PROVIDER` in `.env.local`:

| Value | Behaviour |
| --- | --- |
| `gemini` (default) | Google Gemini over REST. Needs `GEMINI_API_KEY` (server-only, never `NEXT_PUBLIC_`). `GEMINI_MODEL` defaults to `gemini-3.5-flash-lite`. |
| `ollama` | A local model at `OLLAMA_BASE_URL`. |
| `template` | No AI at all. |

If the key is missing, the API errors, the request times out or the output fails validation, the app falls back to deterministic parsing (resumes) or the no-AI template (emails). **Settings → AI provider** shows the live status; it checks the key and model without generating anything.

When Gemini is active, the upload screen tells users their resume text may be sent to Google, and the composer says that generating with AI sends the fact sheet to Google. On Google's free tier, prompts may be used to improve Google's products, so check Google's current terms before using real resumes.

## Auth emails

Local Supabase has email confirmation off, so dev sign-up is instant. On a hosted project with confirmation on, sign-up sends a link to `/auth/confirm`.

- The link handles both the PKCE `?code=` and the `?token_hash=&type=` forms.
- Users are redirected only to same-site paths.
- Invalid or expired links land on `/login` with a notice.

Add `<site-url>/auth/confirm` to the project's redirect allow-list.

## Matching

[src/lib/matching/](src/lib/matching/) scores how well a startup, or one of its founders, fits the signed-in user. It is a pure, deterministic function of two things: the user's profile and the catalog record. No AI is involved, and the same inputs always give the same score.

```text
score = 0.25 × skills + 0.20 × industry + 0.20 × experience + 0.15 × interests + 0.10 × projects + 0.10 × preferences
```

The weights live in [weights.ts](src/lib/matching/weights.ts) and are validated: they must be non-negative and sum to 1. `scoreMatch` accepts custom weights.

### Components

Each component scores 0–100.

| Component | Compares | How it scores |
| --- | --- | --- |
| Skills | Your skills vs. technical areas named in the company's tags, sourced claims and description (e.g. "large language model" → AI/ML) | Share of the company's areas (up to 3) covered by your skills. Two or more matching skills count fully, one counts 0.7. A skill named verbatim in the company's wording adds 0.5. |
| Industry | Preferred industries, plus industry words in your experience and projects | Preferred: 100. Industry words in experience: 70. In projects: 55. Adjacent preferred industry: 40. |
| Experience | Each role (title, employer, summary) vs. the company's areas and industry | Area overlap: 60. Industry overlap: 40. Best entry, plus 15 for each further relevant entry. |
| Interests | Your interests vs. the company's focus. For founders, also shared background: the same institution or employer named in their sourced claims | 1 topic: 60. 2 topics: 85. 3 or more: 100. Shared background with the founder, or one of the founder's listed interests matching yours: 100. |
| Projects | Each project (description and tech) vs. the company's areas and industry | Area overlap: 70. Industry overlap: 30. Best project, plus 15 for each further relevant project. |
| Preferences | Stage, headquarters city and team size vs. your preferences | Share of your preferences met. An unknown company value counts as not met. |

### Rules

- **No assumed matches.** A component with nothing to compare on either side scores 0. Its status says which side lacked data, and the gap appears under *Unknown, so not counted*. Examples: an unknown stage, a Remote preference (public sources don't say whether roles are remote), a founder with no sourced interests.
- **Every point has evidence.** Each point records your words and the catalog's words, with the catalog's public source. The UI shows the three strongest reasons and expandable evidence for each component.
- **Confidence** is the share of total weight for which both sides had data: ≥ 75% is high, ≥ 45% medium, otherwise low.
- **Vocabulary.** The engine compares words through a small, readable vocabulary in [taxonomy.ts](src/lib/matching/taxonomy.ts): tech areas, industry words, adjacent industries, city aliases and institution abbreviations.
  - Generic words that caused false matches are excluded. For example, bare "learning" matched "machine learning"; it now requires "online learning".
  - Short words such as "go" or "rust" are trusted only in explicit skill lists, not in free text.

### Persistence

[src/lib/data/matches.ts](src/lib/data/matches.ts) scores the whole catalog for the user on the server; this takes a few milliseconds.

- It writes a snapshot row to `matches` (score, components, reasons, missing information, weights, algorithm version) only when the `input_hash` changes. The hash covers the inputs the engine reads, the weights and `ALGORITHM_VERSION`.
- Editing your profile, re-importing the catalog or bumping the version therefore refreshes the snapshots. Viewing a page again does not.
- When a draft is saved, it records the snapshot the user saw (`email_drafts.match_snapshot`).

### Where scores appear

- Discover: a score badge and two reasons per card, sorted by best match by default.
- Startup page: the company-level breakdown.
- Founder page: the founder-level breakdown.
- **My matches** (`/matches`): a ranked list.
- Dashboard: top matches.
- Compose: "Common ground you can mention".

## Email generation

[src/lib/email/](src/lib/email/) writes cold-email drafts from facts only. Nothing is saved until the user clicks Save.

1. **Fact sheet.** The server builds a numbered list of facts for one user and founder. Nothing comes from the client.
   - `U`: the user's saved profile.
   - `F`: the founder's verified, sourced claims.
   - `C`: the company.
   - `M`: the common ground the matching engine found.

   Funding and valuation claims are left out on purpose, to avoid "congrats on the raise" flattery.
2. **Generators.**
   - **No-AI template** (always available). This is deterministic: every clause is fixed connective text or copied from the facts. Three variants change the opening, emphasis, ask and subject, so Regenerate gives a different draft.
   - **AI** (Gemini or Ollama, through the existing provider abstraction). The model gets only the fact sheet and must return `{subject, body, facts_used}` citing fact ids.
3. **Grounding guard.** Every AI draft is checked against the fact sheet. It rejects:
   - names, companies, tools or numbers that aren't in the facts, including at the start of a sentence;
   - funding talk, hiring claims ("I saw you're hiring"; asking "if you're hiring" is allowed);
   - claimed relationships ("great to meet you");
   - invented history ("I've followed your work");
   - "like you / we both" without a real shared background or listed interest;
   - a current status inferred from dates ("final-year");
   - flattery, placeholders, links, markdown, and lengths outside 60–180 words.

   If every problem is a specific phrase, those sentences are deleted (deleting can't add a claim), and the UI lists what was removed. Otherwise the model gets one retry with the guard's feedback. If that fails too, or the provider is down, the user gets the template with the reason shown.
4. **Editor.**
   - Generating fills the editor only when nothing unsaved would be lost. Otherwise the draft appears as a suggestion with "Replace editor text" / "Keep my edits". Loading an old version works the same way.
   - Edit and Preview tabs, Copy, Save (new version each time) and Save & mark ready.
   - A **Facts used** panel shows every fact behind the draft, with its source.
5. **Provenance.** Each version stores `generator` (`manual`, `template:1`, `gemini:<model>`, with `+edited` if the user changed it) and `facts_used`, re-checked on the server against the current fact sheet.

The guard is a heuristic. It is strict about names, numbers and known claim patterns, but it can't judge every paraphrase, so the UI reminds users that their own edits aren't fact-checked.

## Outreach CRM and test sends

- **Statuses:** Discovered → Shortlisted → Draft → Ready to send → Sent → Replied → Follow-up → Closed. Moving to Sent asks how it was sent ("I sent it myself" or "Simulate for the demo"), and the label stays on the record. Moving back before Sent clears it.
- **Activity history:** status changes (database trigger), draft saves (with generator), test sends, note edits and follow-up dates are logged in `activity_events`. They appear on the compose page and from the pipeline row's "Activity history".
- **Notes and follow-ups** come from the pipeline row. **Search** covers founder, company and notes, and combines with the status filter.
- **Test send to yourself.** This sends the latest *saved* version to the signed-in user's own address. The address comes from the session, never the request.
  - The message is prefixed `[Test]` and starts with a banner saying it was not sent to the founder.
  - The outreach status does not change, because a test isn't a send.
  - Each attempt, successful or failed, is logged in `email_sends` with the provider's message id. The limit is 10 per hour (`TEST_SEND_HOURLY_LIMIT`).

| `EMAIL_PROVIDER` | Behaviour |
| --- | --- |
| `mailpit` | Local sandbox from `supabase start`. Messages land in <http://127.0.0.1:54324> and never leave the machine. |
| `resend` | Real delivery through Resend's API. Needs `RESEND_API_KEY` and a verified `EMAIL_FROM` domain. |
| `none` (default) | Test sending is disabled, and the button explains why. |

FoundrReach never sends anything to a founder.

## Landing page

`/` is a public page. Signed-in visitors see **Open dashboard** instead of the sign-in links, and nothing redirects. The page follows one worked case from start to finish, so every product panel on it is computed rather than mocked:

- **Data.** [src/lib/showcase](src/lib/showcase) loads the researched catalog with the same rule as `catalog:import`: only re-verified evidence, and only founders whose identity claims all passed. It scores three **fictional sample profiles** with the real matching engine (Riya is the demo account's profile). For each one it writes the best match's email with the no-AI template generator. All of this runs on the server at render time. No database or network call is involved, so the page works even when Supabase is down.
- **Evidence threads.** In the dark section, the email appears one sentence at a time as you scroll. Each sentence draws a thread to the fact or facts it restates. The links come from distinctive-word overlap between the sentence and the fact sheet. Sentences with no link are labelled **fixed wording**, the polite ask. Tests check that only the ask is unsourced and that it names no one.
- **Scroll engine.** [src/vendor/scrollcraft](src/vendor/scrollcraft) is vendored unmodified; see its README. [ScrollEngine](src/components/landing/scroll-engine.tsx) mounts it on the client and destroys it on navigation. Its stylesheet is imported into the `scrollcraft` cascade layer. [globals.css](src/app/globals.css) declares that layer first, so its element resets can never override app styles after client navigation; Next.js keeps route CSS loaded.
- **Fallbacks.** Under reduced motion, pinned sections become ordinary sections, the threads appear fully drawn and the parallax stops. Below 900px the email section is not pinned either: sentences light up as they cross a reading line, and a sticky strip shows their sources. Without JavaScript, all content is visible.
- **Copy rules.** There is no pricing, no testimonials, no logos and no usage numbers. The catalog counts and the date in the FAQ are computed from `data/catalog`, and the weights come from `DEFAULT_WEIGHTS`.

## Data

There are two kinds of catalog records, and the UI labels both.

### Researched catalog (real companies and people)

[data/catalog/startups.json](data/catalog/startups.json) holds **41 Indian startups and 15 founders**, researched on 2026-12-06 from public pages.

#### How it is sourced

- Every fact is stored as evidence `{field, claim, source_url, excerpt}`. The excerpt is copied verbatim from the source page.
- Sources are the companies' own websites (58 of 207 excerpts) and Wikipedia (149 of 207). Wikipedia is a secondary source; each claim links to the exact article, so readers can follow its citations.

#### What the verification step checks

`pnpm catalog:verify` re-fetches every source and checks that each excerpt is still on the page. The comparison ignores case, punctuation and Wikipedia citation markers. It also checks:

- that each founder's LinkedIn or personal-website link appears on the page that is claimed to link it;
- that each company website responds.

The last run passed 185 of 185 checks, and 41 of 41 websites responded.

#### What the import stores

`pnpm catalog:import` stores only verified evidence.

- **Startup fields.** A field (founded year, HQ, stage, size, legal name) is stored only if a verified excerpt supports it; otherwise it shows as **Unknown**.
- **Stage** is set only when a source names the latest round or a stock listing. Companies that were acquired, or whose latest round isn't stated, show Unknown.
- **Founder records.**
  - Founders with no verified identity evidence are skipped.
  - A founder's bio is built only from verified claims. The UI shows each claim with its quote and source.
- **Founder contact provenance.**
  - **No founder emails are stored.** None of the official pages we checked publishes a personal founder email.
  - Each founder records "No public email found", with the date and the exact pages checked.
  - Email patterns are never guessed.
  - LinkedIn is linked only where an official company page links it (2 founders). Everyone else gets a clearly labelled LinkedIn *search* link.
- **Record type.** A record is marked `verified` only when its core evidence and website check passed.

**Updating the catalog.** Edit `startups.json`, then run `pnpm catalog:verify && pnpm catalog:import`. The unit tests enforce four rules:

- every non-null field has supporting evidence;
- every founder has identity evidence and lists the pages checked for contact details;
- no email is stored without its source;
- every excerpt is covered by the committed verification report.

### Sample records (fictional)

`supabase/seed.sql` contains **8 fictional startups and 12 fictional founders**. They use the reserved `.example` TLD and a placeholder source, and the UI badges each one as **Sample**. The demo account's pipeline uses them so the workflow can be exercised without involving real people.

Discover hides sample records by default; **Include fictional sample records** shows them.

## Status

Built and verified in a browser against the local stack:

- Auth: signup, login, demo login, sign-out, protected routes.
- Onboarding: resume upload with structured parsing and an evidence-backed review (tested with both fixture PDFs), then basics, skills and projects, and preferences. Everything persists.
- Email-confirmation route: real tokens, forged tokens, reused tokens and open-redirect attempts were all tested.
- Database security, catalog constraints, match-snapshot isolation and send-log integrity: `pnpm test:db`, 44 checks.
- Profile editing.
- Discover: 41 researched startups. Search and filters (industry, stage, location, size) work. Startup and founder pages show a quote-backed evidence list and contact provenance.
- Shortlisting.
- Email generation: Gemini drafts checked by the grounding guard, a no-AI template fallback, regenerate without losing edits, preview, copy, versions with provenance. Tested live with Gemini against five profiles.
- Test-send-to-self through Mailpit, including the failure path with Mailpit stopped.
- Pipeline: statuses (with a send-label dialog), notes, follow-up dates, search, activity history and removal.
- Full journey with a new account: signup, resume PDF, onboarding, Discover, founder, AI draft, edit, save, test send, simulated send, follow-up, history.
- Dashboard: metrics and charts computed from the user's own rows, plus top matches.
- Matching: weighted, explainable scores on Discover, startup and founder pages, My matches and Compose, with snapshots persisted per user. The ranking tests use four contrasting profiles against the real catalog; the browser was tested with four accounts.
- Settings: AI connectivity check, the actual test-send provider status, and demo reset.
- Landing page and /privacy: checked at 1440, 1280, 1024, 390 and 360px wide, under reduced motion, and through keyboard switching between sample profiles. There is no horizontal overflow. After client navigation, the app's base styles are unchanged.

Not yet implemented:

- OCR for scanned resumes. They are rejected with a message, and the user can enter details manually.
- The AI resume pass is tested only against mocked providers. A live Gemini call needs a real `GEMINI_API_KEY`; the endpoints and error handling were checked with an invalid key.
- Semantic (embedding) matching. Matching is keyword-based by design, so a synonym missing from the vocabulary is not matched.
- Resend delivery is unit-tested with a mocked API only, not against the live service.
- Ollama email generation is untested (no local model was running); the code path is shared with Gemini.
- Self-serve account deletion. /privacy says so.
- Catalog verification is a manual command (`pnpm catalog:verify`), not a scheduled job. The researched data is a snapshot dated 2026-12-06.
