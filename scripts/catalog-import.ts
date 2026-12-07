/**
 * Imports data/catalog/startups.json into Supabase, using the results of
 * `pnpm catalog:verify` (data/catalog/verification.json).
 *
 *   pnpm catalog:import
 *
 * Rules:
 * - Only evidence whose excerpt was found on the live page is stored.
 * - A field (founded year, HQ, stage, size, legal name) is stored only if at least one
 *   of its supporting excerpts was found; otherwise it is stored as unknown (null).
 * - A founder's bio is assembled only from verified claims; founders with no verified
 *   identity evidence are skipped.
 * - record_type is "verified" only when the record's core evidence checked out.
 * - Upserts by slug / (startup, founder name). Nothing is deleted, because users'
 *   outreach may reference existing rows.
 */
import { existsSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import {
  FIELD_EVIDENCE,
  catalogSchema,
  checkKey,
  verificationReportSchema,
  type CatalogFounder,
  type Evidence,
  type EvidenceField,
} from "../src/lib/catalog/schema";
import type { Database } from "../src/types/database";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
if (!existsSync("data/catalog/verification.json")) {
  console.error("No verification report. Run `pnpm catalog:verify` first.");
  process.exit(1);
}

const admin = createClient<Database>(url, serviceKey, { auth: { persistSession: false } });
const catalog = catalogSchema.parse(JSON.parse(readFileSync("data/catalog/startups.json", "utf8")));
const report = verificationReportSchema.parse(JSON.parse(readFileSync("data/catalog/verification.json", "utf8")));
const passed = new Set(report.checks.filter((c) => c.ok).map((c) => checkKey(c.source_url, c.excerpt)));
const siteOk = new Map(report.websites.map((w) => [w.url, w.ok]));

type StoredEvidence = Evidence & { verified: true; checked_at: string };
const verifiedOnly = (items: Evidence[]): StoredEvidence[] =>
  items.filter((e) => passed.has(checkKey(e.source_url, e.excerpt))).map((e) => ({ ...e, verified: true, checked_at: report.checked_at }));
const hasField = (ev: StoredEvidence[], kinds: readonly EvidenceField[]) => ev.some((e) => kinds.includes(e.field));

const BIO_ORDER: EvidenceField[] = ["designation", "founded", "prior_work", "education", "other"];

function founderRow(f: CatalogFounder, startupId: string) {
  const evidence = verifiedOnly(f.evidence);
  const identity = evidence.filter((e) => e.field === "designation" || e.field === "founded");
  if (identity.length === 0) return { skip: `no verified identity evidence` as const };
  const claimed = f.evidence.filter((e) => e.field === "designation" || e.field === "founded").length;

  const ordered = BIO_ORDER.flatMap((field) => evidence.filter((e) => e.field === field));
  const bio = [...new Set(ordered.map((e) => e.claim))].join(" ").slice(0, 1500);
  const background = evidence
    .filter((e) => e.field === "education" || e.field === "prior_work")
    .map((e) => ({ type: e.field === "education" ? "education" : "work", title: e.claim, org: "", source_url: e.source_url }));

  const linkOk = (l: CatalogFounder["linkedin"]) => Boolean(l && passed.has(checkKey(l.linked_from, l.url)));
  const email = f.contact.public_email;

  return {
    row: {
      startup_id: startupId,
      full_name: f.full_name,
      designation: f.designation,
      bio,
      background,
      interests: [],
      evidence,
      linkedin_url: linkOk(f.linkedin) ? f.linkedin!.url : null,
      linkedin_source_url: linkOk(f.linkedin) ? f.linkedin!.linked_from : null,
      website_url: linkOk(f.website) ? f.website!.url : null,
      website_source_url: linkOk(f.website) ? f.website!.linked_from : null,
      public_email: email,
      email_source_url: email ? f.contact.email_source_url : null,
      email_status: email ? ("unverified" as const) : ("not_available" as const),
      contact_checked_at: catalog.researched_at,
      contact_sources_checked: f.contact.sources_checked,
      source_urls: [...new Set(evidence.map((e) => e.source_url))],
      record_type: identity.length === claimed ? ("verified" as const) : ("unverified" as const),
      last_verified_at: report.checked_at,
    },
    dropped: f.evidence.length - evidence.length,
  };
}

async function main() {
  let startupsVerified = 0;
  let foundersImported = 0;
  const notes: string[] = [];

  for (const s of catalog.startups) {
    const evidence = verifiedOnly(s.evidence);
    const keep = <T>(field: keyof typeof FIELD_EVIDENCE, value: T | null): T | null => {
      if (value === null) return null;
      if (hasField(evidence, FIELD_EVIDENCE[field]!)) return value;
      notes.push(`${s.slug}: ${field} "${String(value)}" not stored (no verified excerpt)`);
      return null;
    };
    const coreOk = hasField(evidence, FIELD_EVIDENCE.description!) && siteOk.get(s.website) === true;
    if (coreOk) startupsVerified++;
    else notes.push(`${s.slug}: stored as UNVERIFIED (description excerpt or website check failed)`);

    const primary = evidence.find((e) => e.field === "what_it_does")?.source_url ?? s.website;
    const { data: startup, error } = await admin
      .from("startups")
      .upsert(
        {
          slug: s.slug,
          name: s.name,
          legal_name: keep("legal_name", s.legal_name),
          domain: s.domain,
          website: s.website,
          industry: s.industry,
          tags: s.tags,
          stage: keep("stage", s.stage),
          hq_city: keep("hq_city", s.hq_city),
          founded_year: keep("founded_year", s.founded_year),
          size_band: keep("size_band", s.size_band),
          description: s.description,
          source_url: primary,
          evidence,
          record_type: coreOk ? "verified" : "unverified",
          last_verified_at: report.checked_at,
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();
    if (error) throw new Error(`${s.slug}: ${error.message}`);

    for (const f of s.founders) {
      const result = founderRow(f, startup.id);
      if ("skip" in result) {
        notes.push(`${s.slug}/${f.full_name}: skipped (${result.skip})`);
        continue;
      }
      if (result.dropped) notes.push(`${s.slug}/${f.full_name}: ${result.dropped} unverified claim(s) left out of bio`);
      const { error: fe } = await admin.from("founders").upsert(result.row, { onConflict: "startup_id,full_name" });
      if (fe) throw new Error(`${s.slug}/${f.full_name}: ${fe.message}`);
      foundersImported++;
    }
  }

  console.log(`Imported ${catalog.startups.length} startups (${startupsVerified} verified) and ${foundersImported} founders.`);
  console.log(`Verification date: ${report.checked_at}`);
  if (notes.length) console.log(`\nNotes:\n${notes.map((n) => `  - ${n}`).join("\n")}`);
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
