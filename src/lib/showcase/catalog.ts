import catalogJson from "../../../data/catalog/startups.json";
import reportJson from "../../../data/catalog/verification.json";
import { catalogSchema, checkKey, verificationReportSchema, type Evidence } from "@/lib/catalog/schema";
import type { CatalogEvidence, FounderWithStartup, Startup } from "@/lib/types";

/**
 * The researched catalog (data/catalog) as founder records, for the public
 * landing page. It applies the same rule as scripts/catalog-import.ts: only
 * evidence whose excerpt was re-found on its source page is kept, and a founder
 * without a verified identity claim is left out. Nothing here is invented, and
 * no sample records are included.
 */

const catalog = catalogSchema.parse(catalogJson);
const report = verificationReportSchema.parse(reportJson);
const passed = new Set(report.checks.filter((c) => c.ok).map((c) => checkKey(c.source_url, c.excerpt)));
const siteOk = new Map(report.websites.map((w) => [w.url, w.ok]));

const verifiedOnly = (items: Evidence[]): CatalogEvidence[] =>
  items
    .filter((e) => passed.has(checkKey(e.source_url, e.excerpt)))
    .map((e) => ({ ...e, verified: true, checked_at: report.checked_at }));

const has = (ev: CatalogEvidence[], field: string) => ev.some((e) => e.field === field);

let verifiedStartups: string[] = [];

function build(): FounderWithStartup[] {
  const out: FounderWithStartup[] = [];
  verifiedStartups = [];
  for (const s of catalog.startups) {
    const evidence = verifiedOnly(s.evidence);
    if (!has(evidence, "what_it_does") || siteOk.get(s.website) !== true) continue;
    verifiedStartups.push(s.name);
    const keep = <T,>(field: string, value: T | null) => (value !== null && has(evidence, field) ? value : null);
    const startup = {
      id: s.slug,
      slug: s.slug,
      name: s.name,
      legal_name: keep("legal_name", s.legal_name),
      domain: s.domain,
      website: s.website,
      industry: s.industry,
      tags: s.tags,
      stage: keep("funding_stage", s.stage) ?? keep("listing_status", s.stage),
      hq_city: keep("headquarters", s.hq_city),
      founded_year: keep("founded_year", s.founded_year),
      size_band: keep("employees", s.size_band),
      description: s.description,
      source_url: evidence.find((e) => e.field === "what_it_does")?.source_url ?? s.website,
      evidence,
      record_type: "verified",
      last_verified_at: report.checked_at,
      created_at: report.checked_at,
      updated_at: report.checked_at,
    } as Startup;

    for (const f of s.founders) {
      const fe = verifiedOnly(f.evidence);
      const identity = fe.filter((e) => e.field === "designation" || e.field === "founded");
      const claimed = f.evidence.filter((e) => e.field === "designation" || e.field === "founded").length;
      if (identity.length === 0 || identity.length !== claimed) continue;
      out.push({
        id: `${s.slug}:${f.full_name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        startup_id: s.slug,
        full_name: f.full_name,
        designation: f.designation,
        bio: null,
        background: [],
        interests: [],
        evidence: fe,
        linkedin_url: null,
        linkedin_source_url: null,
        website_url: null,
        website_source_url: null,
        public_email: f.contact.public_email,
        email_source_url: f.contact.public_email ? f.contact.email_source_url : null,
        email_status: f.contact.public_email ? "unverified" : "not_available",
        contact_checked_at: catalog.researched_at,
        contact_sources_checked: f.contact.sources_checked,
        source_urls: [...new Set(fe.map((e) => e.source_url))],
        record_type: "verified",
        last_verified_at: report.checked_at,
        created_at: report.checked_at,
        updated_at: report.checked_at,
        startup,
      } as FounderWithStartup);
    }
  }
  return out;
}

let cached: FounderWithStartup[] | null = null;
export function catalogFounders(): FounderWithStartup[] {
  cached ??= build();
  return cached;
}

/** Real counts from the researched catalog, for copy that mentions its size. */
export function catalogStats() {
  const founders = catalogFounders();
  return {
    startups: verifiedStartups.length,
    /** Names of the verified startups, in catalog order. */
    startupNames: [...verifiedStartups],
    founders: founders.length,
    checkedAt: report.checked_at,
  };
}
