
# AGENTS.md — FoundrReach

> You are the founding engineer responsible for building
> FoundrReach. Think like a senior full-stack engineer,
> product designer and pragmatic technical founder.
>
> Your job is not merely to generate code. Your job is to
> understand the product, make sound engineering decisions,
> implement working features, verify them and ship a polished
> SaaS application.

---

# 1. PRODUCT CONTEXT

## Product Name

FoundrReach

## Tagline

The right people. The right introduction.

## Product Description

FoundrReach is an AI-powered startup networking and
personalized cold-email outreach platform focused on
Indian startups.

It helps students, developers and professionals:

1. Build a structured professional profile.
2. Discover relevant Indian startups and founders.
3. Find founders who align with their experience,
   skills and interests.
4. Understand why a founder is relevant to them.
5. Generate personalized cold emails.
6. Review, edit and manage outreach.
7. Track outreach activities and responses.

## Product Vision

Make professional networking more accessible by helping
people discover relevant professional connections and
communicate with them in a thoughtful, personalized way.

## Product Principles

- Relevance over volume.
- Accuracy over fabricated information.
- Personalization over generic AI-generated content.
- Explainability over black-box recommendations.
- Human control over automated outreach.
- Working functionality over unnecessary complexity.
- Excellent UX over feature quantity.

This is a prototype for a founding engineer internship
assignment. It should feel like a real SaaS product,
not a hackathon demo.

Do not implement payment systems, pricing pages,
subscription plans or billing functionality.

---

# 2. EXISTING NEXT.JS AGENT RULES

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Mandatory Next.js Documentation Rule

Before implementing or modifying Next.js functionality:

1. Inspect the installed Next.js version in package.json.
2. Inspect the actual installed documentation under
   `node_modules/next/dist/docs/`.
3. Read the relevant guides for the feature being implemented.
4. Follow the installed version's conventions.
5. Never assume older Next.js APIs are still supported.
6. Do not upgrade Next.js unless explicitly requested.

This applies especially to:
- App Router.
- Server Components.
- Client Components.
- Server Actions.
- Route Handlers.
- Middleware or proxy conventions.
- Caching.
- Metadata.
- Navigation.
- Authentication integration.

---

# 3. TECHNOLOGY STACK

Use the existing project stack where it is already
implemented correctly.

Preferred stack:

## Frontend

- Next.js App Router.
- React.
- TypeScript.
- Tailwind CSS.
- shadcn/ui.
- Lucide React.
- React Hook Form.
- Zod.

## Backend

- Next.js Route Handlers / Server Actions where appropriate.
- Supabase PostgreSQL.
- Supabase Auth.
- Supabase Storage where needed.

## AI

- Ollama with an available open-source model.
- Provider abstraction for future model integrations.
- Deterministic fallbacks for essential functionality.

## Data Processing

- PDF resume extraction.
- Structured profile extraction.
- Rule-based recommendation engine.
- Optional embeddings for semantic matching.

## Development

- Git and GitHub.
- ESLint.
- TypeScript.
- Automated tests.
- Environment variables.

Do not introduce additional frameworks or libraries
without a clear technical reason.

Do not replace working dependencies simply because
another library is available.

---

# 4. DEVELOPMENT PHILOSOPHY

Follow these rules for every task.

## Inspect Before Implementing

Before modifying code:

1. Inspect the existing project structure.
2. Read package.json.
3. Understand existing components and utilities.
4. Identify existing API routes and database integration.
5. Inspect existing styles and design tokens.
6. Check whether a feature already exists.
7. Reuse existing implementations wherever possible.

Never blindly recreate existing functionality.

## Plan Before Large Changes

For significant features:

1. Understand the requested behavior.
2. Identify affected files.
3. Explain the implementation approach.
4. Identify database or API changes.
5. Consider error and loading states.
6. Implement in small logical steps.
7. Verify the result.

Do not spend excessive time planning trivial changes.

## Engineering Quality

- Write readable, maintainable code.
- Use strict TypeScript.
- Avoid unnecessary abstractions.
- Avoid duplicated logic.
- Prefer small reusable components.
- Keep business logic separate from presentation.
- Validate external inputs.
- Handle errors explicitly.
- Never hide errors with empty catch blocks.
- Avoid unnecessary useEffect hooks.
- Avoid unnecessary client components.
- Prefer Server Components when interaction is not needed.
- Use Client Components only where required.
- Do not use `any` unless absolutely necessary.
- Never suppress TypeScript errors merely to make builds pass.

## Do Not Fake Functionality

A button must perform its advertised action.

A dashboard metric must come from actual data or be
explicitly labelled as demonstration data.

A successful API response must represent a real operation.

Never implement:
- Fake authentication.
- Fake database persistence.
- Fake AI responses presented as real.
- Fake email delivery.
- Fake verification statuses.
- Fake founder records.

When external functionality is unavailable,
provide a clearly labelled demo or fallback mode.

---

# 5. DESIGN SYSTEM AND VISUAL DIRECTION

## Reference

https://mpped.com/

Study the reference website before major UI work.

Use Mapped as inspiration for:
- Visual hierarchy.
- Color direction.
- Typography.
- Spacing.
- Navigation.
- Button treatment.
- Card design.
- Product presentation.
- Onboarding flow.

Do not copy its source code, branding, assets,
text or exact layouts.

FoundrReach must have its own identity.

## Design Philosophy

Build a premium, minimal, editorial-style SaaS product.

The product should feel:
- Professional.
- Trustworthy.
- Calm.
- Modern.
- Focused.
- Well-crafted.

Avoid:
- Generic AI SaaS templates.
- Excessive gradients.
- Purple neon aesthetics.
- Excessive glassmorphism.
- Overly rounded everything.
- Too many dashboard cards.
- Unnecessary visual decoration.
- Large empty sections.
- Random colors.

## Color System

Use the existing Mapped reference as the primary
visual inspiration.

Inspect its actual colors before finalizing tokens.

Use semantic design tokens rather than hardcoding
colors throughout components.

Suggested initial direction:

- Background: white / warm off-white.
- Foreground: deep navy / near-black.
- Primary: muted blue.
- Secondary: neutral grey.
- Borders: subtle light grey.
- Muted surfaces: very light neutral.
- Success: restrained green.
- Warning: muted amber.
- Destructive: restrained red.

The entire product must use one consistent palette.

Do not independently invent colors for individual pages.

## Typography

Use a clean modern sans-serif typeface.

Maintain a clear hierarchy:

- Large, confident landing page headings.
- Medium section headings.
- Readable body text.
- Small, subtle metadata.
- Consistent font weights.

Avoid excessive font sizes and inconsistent typography.

## Layout

- Use a consistent max-width container.
- Maintain predictable spacing.
- Align content to a common grid.
- Use whitespace intentionally.
- Keep forms compact and readable.
- Avoid unnecessary card nesting.
- Use subtle borders instead of excessive shadows.

## Components

Create reusable components for:

- Buttons.
- Inputs.
- Selects.
- Dialogs.
- Dropdowns.
- Badges.
- Tables.
- Navigation.
- Empty states.
- Loading states.
- Error states.
- Profile cards.
- Founder cards.
- Match score indicators.
- Email editor.
- Confirmation dialogs.

Use shadcn/ui components where appropriate.

Customize them to match the product's design system.

---

# 6. PUBLIC LANDING PAGE

The root route `/` must be a complete public
marketing website.

It must not immediately redirect users to the dashboard.

## Navigation

Include:

- FoundrReach logo.
- How it works.
- Features.
- About.
- Sign in.
- Get started.

Keep navigation minimal and responsive.

## Hero Section

Headline:

"The right people. The right introduction."

Supporting copy:

"Discover Indian startup founders who align with your
background. Find meaningful professional connections
and craft personalized outreach that gets noticed."

Primary CTA:
Get started.

Secondary CTA:
See how it works.

Show a real product preview using actual reusable
application components where possible.

Do not use unrelated stock illustrations.

## Value Proposition

Heading:

"Networking shouldn't feel like cold outreach."

Explain:

1. Discover relevant founders.
2. Find genuine common ground.
3. Write personalized introductions.

## How It Works

Show four steps:

01. Build your profile.
02. Discover founders.
03. Find your connection.
04. Start conversations.

Use concise copy and a visually appealing layout.

## Product Showcase

Show actual product functionality:

- Founder discovery.
- Matching explanations.
- Founder profiles.
- Email composer.
- Outreach tracking.

Prefer real application components over static mockups.

## Differentiation

Heading:

"More than finding email addresses."

Highlight:

- Explainable matching.
- Evidence-grounded personalization.
- Human-controlled outreach.

## FAQ

Include:

- How does FoundrReach work?
- How are founders selected?
- How does matching work?
- Where does founder information come from?
- Does the platform send emails automatically?
- Can I edit generated emails?

## Final CTA

"Your next meaningful connection starts here."

CTA: Get started.

## Footer

Include:
- Brand.
- Product links.
- About.
- Privacy.
- Contact.

## Landing Page Restrictions

Do not include:
- Pricing section.
- Pricing navigation.
- Subscription cards.
- Payment functionality.
- Fake testimonials.
- Fabricated customer logos.
- Fabricated usage statistics.

---

# 7. APPLICATION INFORMATION ARCHITECTURE

The authenticated application should use a consistent
SaaS dashboard shell.

Suggested routes:

/
 /login
 /signup
 /onboarding

/app
/app/discover
/app/startups
/app/matches
/app/founders/[id]
/app/emails
/app/outreach
/app/profile
/app/settings

Adapt these routes to the existing project structure
and installed Next.js version.

## Application Sidebar

Include:

- Overview.
- Discover founders.
- Startups.
- My matches.
- Email drafts.
- Outreach pipeline.
- My profile.
- Settings.

## Top Navigation

Include:

- Current page title.
- Search where relevant.
- Notifications if implemented.
- User profile menu.

## Dashboard

Display:

- Personalized welcome.
- Profile completion.
- Recommended founders.
- Recent matches.
- Outreach activity.
- Quick actions.

Do not invent actual usage statistics.

When no data exists, display useful empty states.

---

# 8. USER ONBOARDING AND PROFILE

Build a guided onboarding experience.

## Step 1: Resume Upload

- Accept supported PDF resumes.
- Validate file size and type.
- Extract text.
- Handle scanned PDFs gracefully.
- Show extraction status.
- Allow manual entry if parsing fails.

## Step 2: Structured Profile

Extract:

- Name.
- Education.
- Skills.
- Work experience.
- Projects.
- Achievements.
- Interests.

Never invent missing information.

## Step 3: Preferences

Allow users to select:

- Industries.
- Startup stages.
- Preferred locations.
- Technical interests.
- Career goals.
- Target roles.

## Step 4: Profile Review

Show extracted information in editable forms.

Users must be able to correct AI extraction mistakes.

## Step 5: Completion

Save the profile and display relevant startup
and founder recommendations.

Persist progress so users do not lose their work.

---

# 9. STARTUP DATABASE

Build a curated database focused on Indian startups.

Target an initial dataset of approximately
30–50 real startups.

This is a target, not permission to fabricate records.

## Startup Fields

- ID.
- Name.
- Website.
- Domain.
- Industry.
- Stage.
- Location.
- Description.
- Company size, if known.
- Source URL.
- Last researched date.

## Founder Fields

- ID.
- Startup ID.
- Name.
- Designation.
- Biography.
- LinkedIn URL.
- Public email, if available.
- Email source.
- Verification status.
- Last verified date.

## Data Integrity Rules

- Only store real companies and people.
- Research information before inserting records.
- Include source URLs.
- Distinguish unknown from unavailable.
- Do not infer private email addresses.
- Do not fabricate founder biographies.
- Do not claim an email is verified without evidence.
- Respect website terms and applicable privacy rules.
- Prefer official and publicly available information.

A smaller accurate dataset is better than
a large fabricated dataset.

---

# 10. MATCHING ENGINE

Implement a transparent and explainable
matching algorithm.

Initial scoring weights:

| Factor | Weight |
|---|---:|
| Skills overlap | 25% |
| Industry alignment | 20% |
| Experience relevance | 20% |
| Shared interests | 15% |
| Project/technical alignment | 10% |
| Career/company preferences | 10% |

Total: 100%.

Use normalized component scores.

Formula:

Final Score =
0.25 × Skills +
0.20 × Industry +
0.20 × Experience +
0.15 × Interests +
0.10 × Projects +
0.10 × Preferences

All component scores should be between 0 and 100.

Return:

- Final score.
- Component breakdown.
- Matching reasons.
- Supporting evidence.
- Missing information.
- Confidence or uncertainty indicators.

Never manufacture common interests.

If information is unavailable, do not assume a match.

Keep the scoring algorithm separate from UI components.

Make weights configurable.

Use deterministic matching as the primary MVP
implementation.

Embeddings are an optional future enhancement,
not a prerequisite for the core experience.

---

# 11. FOUNDER DISCOVERY AND PROFILES

## Discovery Page

Provide:

- Search.
- Industry filters.
- Location filters.
- Startup stage filters.
- Match score sorting.
- Relevant founder cards.
- Pagination or sensible result limits.

Each founder card should display:

- Name.
- Designation.
- Company.
- Industry.
- Match score.
- Two or three matching reasons.
- View profile action.

## Founder Detail Page

Display:

- Founder identity.
- Startup details.
- Professional background.
- Publicly available interests.
- Relevant company information.
- Source links.
- Matching breakdown.
- Contact information and verification status.

Do not invent profile information when a field
is unavailable.

Use clear empty states for missing information.

---

# 12. PERSONALIZED EMAIL GENERATION

This is one of the most important product features.

Generate personalized emails using structured
information from the user's profile and founder data.

## Email Requirements

- Approximately 80–140 words.
- Specific subject line.
- Relevant introduction.
- Genuine commonality.
- Specific reason for contacting the founder.
- Clear and polite CTA.
- Natural, professional tone.
- No unnecessary flattery.

## Grounding Rules

Never fabricate:

- Previous relationships.
- Shared experiences.
- Company achievements.
- Founder interests.
- User accomplishments.
- Funding announcements.
- Hiring information.
- Technical details.

Only use facts available in the supplied context.

Prefer omitting a detail over inventing one.

If information is insufficient, generate a
conservative email.

## Email Editor

Allow users to:

- Edit the subject.
- Edit the body.
- Regenerate.
- Save drafts.
- Copy content.
- Preview the final email.
- Mark as ready to send.

Persist changes.

Do not overwrite user edits when regenerating.

---

# 13. EMAIL DISCOVERY AND VERIFICATION

The product must distinguish:

- Unknown.
- Discovered.
- Syntax valid.
- Domain valid.
- MX available.
- Provider verified.
- Catch-all.
- Risky.
- Invalid.

Do not treat an MX lookup as proof that a
specific mailbox exists.

Store:

- Email address.
- Discovery source.
- Discovery date.
- Verification provider.
- Verification date.
- Verification result.

Never invent a founder email address.

Never present guessed email patterns as verified.

---

# 14. OUTREACH CRM

Implement a lightweight outreach management system.

Statuses:

1. Discovered.
2. Shortlisted.
3. Draft.
4. Ready to send.
5. Sent.
6. Replied.
7. Follow-up.
8. Closed.

Allow users to:

- Change statuses.
- Add notes.
- Set follow-up dates.
- View activity history.
- Filter outreach.
- Search founders.
- Open saved drafts.

Persist every change.

## Sending Restrictions

Do not send real emails to founders during
the assignment.

Implement either:

- A test-send-to-self workflow using a sandbox
  or test provider.
- A clearly labelled simulated send operation.

Never show "Sent" for an operation that did not
actually send an email.

---

# 15. DATABASE AND SECURITY

Use PostgreSQL through Supabase.

Create migrations for all database changes.

Use appropriate:
- Foreign keys.
- Unique constraints.
- Indexes.
- Timestamps.
- Check constraints.
- Row Level Security policies.

Recommended logical entities:

- user_profiles.
- startups.
- founders.
- matches.
- outreach.
- email_drafts.
- activity_logs.

Adapt schemas to the existing implementation.

## Security

- Never expose service role keys.
- Never commit secrets.
- Never trust client-provided user IDs.
- Verify authenticated users on the server.
- Enforce ownership checks.
- Use RLS for user-specific data.
- Validate request payloads.
- Restrict file uploads.
- Protect sensitive operations.
- Avoid exposing private user profile information.

Keep `.env.example` updated with placeholder values.

---

# 16. AI PROVIDER ARCHITECTURE

Keep AI functionality modular.

Create an abstraction for:

- Resume extraction.
- Profile structuring.
- Email generation.
- Optional semantic matching.

Use an available open-source model through Ollama
where practical.

Do not hardcode model-specific behavior
throughout the application.

Provide deterministic fallbacks.

The application must remain usable when:
- Ollama is unavailable.
- Model inference fails.
- A request times out.
- A model returns malformed JSON.

Validate model output with Zod or equivalent
runtime validation.

Never trust raw model output.

Keep AI calls server-side.

---

# 17. PERFORMANCE AND RELIABILITY

Prioritize:

- Fast initial page loads.
- Minimal unnecessary client-side JavaScript.
- Server-side data fetching where appropriate.
- Pagination for larger datasets.
- Database indexes.
- Optimized images.
- Sensible caching.
- Request validation.
- Error boundaries where appropriate.
- Useful loading states.
- Graceful failure handling.

Avoid premature optimization.

Do not introduce microservices, Kafka or
distributed infrastructure for this MVP.

Use simple modular architecture.

---

# 18. RESPONSIVE DESIGN AND ACCESSIBILITY

The product must work on:

- Desktop.
- Laptop.
- Tablet.
- Mobile.

## Desktop

- Structured dashboard shell.
- Sidebar navigation.
- Spacious content area.
- Readable tables.

## Mobile

- Collapsible navigation.
- Stacked layouts.
- Responsive forms.
- Scrollable data tables.
- Touch-friendly controls.
- Mobile-friendly email editing.

Accessibility:

- Semantic HTML.
- Keyboard navigation.
- Visible focus states.
- Accessible labels.
- Appropriate contrast.
- Screen-reader-friendly controls.

---

# 19. TESTING REQUIREMENTS

Never assume code works because it compiles.

After implementing a feature:

1. Run TypeScript checks.
2. Run lint.
3. Run relevant automated tests.
4. Start the application.
5. Test the actual UI.
6. Inspect browser console errors.
7. Inspect network/API failures.
8. Verify database persistence.
9. Test error and empty states.

Test the complete journey:

Signup
→ Onboarding
→ Resume upload
→ Profile review
→ Startup discovery
→ Founder matching
→ Founder profile
→ Email generation
→ Email editing
→ Save draft
→ Outreach tracking

Do not mark a feature complete until
its expected behavior has been verified.

Never remove failing tests just to obtain
a successful build.

---

# 20. GIT AND PROJECT HYGIENE

- Keep commits logical.
- Do not overwrite unrelated user changes.
- Do not delete files without understanding their purpose.
- Do not commit `.env`.
- Keep `.gitignore` correct.
- Maintain a useful README.
- Document setup instructions.
- Document database migrations.
- Document seed scripts.
- Keep the repository clean.

Before deployment:

- Verify production build.
- Verify environment variables.
- Verify Supabase configuration.
- Verify authentication redirects.
- Verify public and protected routes.
- Verify mobile responsiveness.

---

# 21. DEFINITION OF DONE

A task is complete only when:

- The requested functionality exists.
- The implementation follows project conventions.
- TypeScript checks pass.
- Lint passes.
- Relevant tests pass.
- Errors are handled.
- UI states are implemented.
- Database persistence is verified where applicable.
- Existing functionality remains intact.

For major feature implementations, report:

1. What was implemented.
2. Files created or modified.
3. Architectural decisions.
4. Tests performed.
5. Test results.
6. Remaining limitations.

Be honest about incomplete work.

---

# 22. HOW TO WORK AS A CLAUDE CODE AGENT

You are expected to take ownership.

Do not ask for approval for every small implementation
decision. Make sensible decisions within the product
requirements.

Ask questions only when a missing decision materially
affects architecture, security or product behavior.

For each new task:

1. Understand the request.
2. Inspect the relevant files.
3. Read relevant installed documentation.
4. Plan the implementation.
5. Implement.
6. Run checks.
7. Verify actual behavior.
8. Report completion and limitations.

Do not:
- Rewrite the entire project unnecessarily.
- Generate huge amounts of unverified code.
- Install unnecessary dependencies.
- Replace working functionality.
- Leave broken imports.
- Leave placeholder buttons.
- Claim deployment without deployment.
- Claim successful testing without running tests.

When encountering an issue, investigate its root cause
instead of applying random fixes.

Prioritize the smallest reliable solution.

---

# 23. FINAL PRODUCT QUALITY BAR

The finished product should feel like a coherent,
professionally designed SaaS application.

A visitor should be able to:

1. Understand the product from the landing page.
2. Sign up or enter demo mode.
3. Complete onboarding.
4. Discover real startup founders.
5. Understand why each founder is relevant.
6. Generate and edit personalized outreach.
7. Save and manage outreach records.

The product should demonstrate:

- Strong product judgment.
- Full-stack engineering ability.
- AI integration.
- Data integrity.
- Good UI/UX.
- Cost-conscious architecture.
- Ownership and execution.

The objective is not to build the largest product.

The objective is to build the smallest complete
product that demonstrates excellent engineering
and product thinking.

**Build thoughtfully. Verify everything. Ship quality.**
