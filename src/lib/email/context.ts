import type { MatchResult } from "@/lib/matching";
import type { FounderWithStartup, Profile } from "@/lib/types";
import type { EmailContext, EmailFact, FactKind } from "./types";

/**
 * Claims we deliberately keep out of emails even when sourced: funding and
 * valuation news invites flattery ("congrats on the raise") and dates quickly.
 */
const EXCLUDED_CLAIM_FIELD = /fund|valuation|revenue|investor|ipo|listing|acquisition/i;

const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const firstName = (full: string) => clean(full).split(" ")[0] ?? "";
const firstSentence = (s: string) => {
  const m = /^(.+?[.!?])(\s|$)/.exec(clean(s));
  return m ? m[1] : clean(s);
};
const range = (a: string, b: string) => (a || b ? ` (${[a, b].filter(Boolean).join("–")})` : "");

/**
 * Builds the complete, numbered fact sheet for one email. Pure and deterministic:
 * the same profile, founder and match always give the same facts with the same ids.
 * Nothing outside this sheet may appear in a generated email.
 */
export function buildEmailContext(profile: Profile, founder: FounderWithStartup, match: MatchResult | null): EmailContext {
  const facts: EmailFact[] = [];
  const counters: Record<FactKind, number> = { user: 0, founder: 0, company: 0, match: 0 };
  const prefix: Record<FactKind, string> = { user: "U", founder: "F", company: "C", match: "M" };
  const add = (kind: FactKind, label: string, text: string, source_url: string | null = null) => {
    const t = clean(text);
    if (!t) return;
    counters[kind] += 1;
    facts.push({ id: `${prefix[kind]}${counters[kind]}`, kind, label, text: t, source_url });
  };

  // ---- You (only what the user saved on their profile) ----------------------
  const fullName = clean(profile.full_name);
  const experience = profile.experience.map((e) => ({ role: clean(e.role), company: clean(e.company), summary: clean(e.summary) }));
  const education = profile.education.map((e) => ({ institution: clean(e.institution), degree: clean(e.degree), field: clean(e.field) }));
  const projects = profile.projects.map((p) => ({ name: clean(p.name), description: clean(p.description), tech: (p.tech ?? []).map(clean).filter(Boolean) }));
  const links = [profile.linkedin_url, profile.github_url, profile.portfolio_url].map(clean).filter(Boolean);

  if (fullName) add("user", "Your name", fullName);
  if (clean(profile.headline)) add("user", "Your headline", clean(profile.headline));
  profile.experience.forEach((e, i) => {
    const x = experience[i];
    add("user", "Your experience", `${x.role} at ${x.company}${range(clean(e.start), clean(e.end))}.${x.summary ? ` ${x.summary}` : ""}`);
  });
  profile.education.forEach((e, i) => {
    const x = education[i];
    const what = [x.degree, x.field].filter(Boolean).join(" in ");
    add("user", "Your education", `${what ? `${what} at ` : ""}${x.institution}${range(clean(e.start), clean(e.end))}`);
  });
  projects.forEach((p) => {
    add("user", "Your project", `${p.name}${p.description ? `: ${p.description}` : ""}${p.tech.length ? ` (built with ${p.tech.join(", ")})` : ""}`);
  });
  if (profile.skills.length) add("user", "Your skills", profile.skills.map(clean).join(", "));
  profile.achievements.forEach((a) => add("user", "Your achievement", a));
  if (profile.interests.length) add("user", "Your interests", profile.interests.map(clean).join(", "));
  if (profile.target_roles.length) add("user", "Roles you are looking for", profile.target_roles.map(clean).join(", "));

  // ---- Founder (catalog data with public sources only) ----------------------
  const s = founder.startup;
  const founderSource = founder.source_urls[0] ?? null;
  add("founder", "Founder", `${clean(founder.full_name)}, ${clean(founder.designation)} at ${clean(s.name)}`, founderSource);
  for (const e of founder.evidence) {
    if (!e.verified || EXCLUDED_CLAIM_FIELD.test(e.field)) continue;
    add("founder", "Sourced fact about the founder", e.claim, e.source_url);
  }
  if (!founder.evidence.length) {
    for (const b of founder.background) add("founder", "Founder background", `${b.title}${b.org ? `, ${b.org}` : ""}`, b.source_url ?? founderSource);
    if (founder.bio) add("founder", "Founder bio", founder.bio, founderSource);
  }
  if (founder.interests.length) add("founder", "Founder's listed interests", founder.interests.join(", "), founderSource);

  // ---- Company --------------------------------------------------------------
  const whatItDoes = s.evidence.find((e) => e.field === "what_it_does" && e.verified)?.claim;
  add("company", "Company", `${clean(s.name)} (${s.industry})`, s.source_url);
  add("company", "What the company does", s.description, s.source_url);
  if (whatItDoes && clean(whatItDoes) !== clean(s.description)) add("company", "What the company does (sourced)", whatItDoes, s.source_url);
  if (s.hq_city) add("company", "Headquarters", s.hq_city, s.source_url);

  // ---- Common ground the matching engine found (already evidence-backed) ----
  const reasons = match?.reasons ?? [];
  for (const r of reasons) {
    add("match", "Common ground", `${r.text} (you: ${r.evidence.you}; them: ${r.evidence.them})`, r.evidence.source_url);
  }

  return {
    user: {
      fullName,
      firstName: firstName(fullName),
      headline: clean(profile.headline),
      targetRoles: profile.target_roles.map(clean).filter(Boolean),
      skills: profile.skills.map(clean).filter(Boolean),
      experience,
      education,
      projects,
      links,
    },
    founder: { fullName: clean(founder.full_name), firstName: firstName(founder.full_name), designation: clean(founder.designation) },
    company: { name: clean(s.name), industry: s.industry, summary: firstSentence(whatItDoes ?? s.description), recordType: s.record_type },
    reasons,
    facts,
  };
}

/** All text a generated email is allowed to draw names, numbers and claims from. */
export function contextCorpus(ctx: EmailContext): string {
  return [ctx.user.fullName, ctx.founder.fullName, ctx.company.name, ctx.company.industry, ...ctx.user.links, ...ctx.facts.map((f) => f.text)].join("\n");
}
