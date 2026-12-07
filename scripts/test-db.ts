/**
 * Database security checks against a running Supabase instance, bypassing the UI.
 * Verifies RLS, column grants, CHECK constraints and storage policies.
 *
 *   pnpm test:db          (requires `pnpm db:start` and .env.local)
 *
 * Creates two throwaway users ("alice" = victim, "mallory" = attacker) and
 * deletes them afterwards. Exits non-zero if any check fails.
 */
import { existsSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anonKey || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
// Untyped clients on purpose: the attacker sends payloads the generated types would reject.
const admin = createClient(url, serviceKey, opts);
const results: { ok: boolean; name: string; detail: string }[] = [];
const check = (name: string, ok: boolean, detail = "") => results.push({ ok, name, detail });
const rows = (r: { data: unknown[] | null }) => r.data?.length ?? 0;
const PDF = new Blob(["%PDF-1.4\n%test\n"], { type: "application/pdf" });

async function makeUser(label: string): Promise<{ id: string; client: SupabaseClient }> {
  const email = `${label}+${Date.now()}@test.foundrreach.dev`;
  const password = `pw-${crypto.randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw new Error(`createUser ${label}: ${error?.message}`);
  const client = createClient(url!, anonKey!, opts);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw new Error(`signIn ${label}: ${signIn.error.message}`);
  return { id: data.user.id, client };
}

async function main() {
  const created: string[] = [];
  try {
    const alice = await makeUser("alice");
    created.push(alice.id);
    const mallory = await makeUser("mallory");
    created.push(mallory.id);
    const anon = createClient(url!, anonKey!, opts);

    const founder = await admin.from("founders").select("id, startup_id").limit(1).single();
    if (founder.error) throw new Error(`No founders in catalog — run \`pnpm db:reset\`: ${founder.error.message}`);
    const founderId: string = founder.data.id;
    const startupId: string = founder.data.startup_id;

    // --- Profile auto-creation + victim data -----------------------------------
    const aliceProfile = await alice.client.from("profiles").select("id").eq("id", alice.id).single();
    check("signup trigger creates a profile row", !aliceProfile.error, aliceProfile.error?.message);

    const ao = await alice.client.from("outreach").insert({ founder_id: founderId, status: "shortlisted" }).select("id").single();
    check("user can create own outreach", !ao.error, ao.error?.message);
    const ad = await alice.client
      .from("email_drafts")
      .insert({ outreach_id: ao.data?.id, subject: "Hello", body: "Body text", word_count: 2, generator: "manual" })
      .select("id")
      .single();
    check("user can create own draft", !ad.error, ad.error?.message);
    const pr = await alice.client
      .from("profiles")
      .update({ resume_text: "Alice resume text", resume_parsed: { parserVersion: "test" }, resume_filename: "a.pdf" })
      .eq("id", alice.id)
      .select("id");
    check("user can store own parsed resume", !pr.error && rows(pr) === 1, pr.error?.message);

    // --- Cross-user isolation --------------------------------------------------
    let r;
    r = await mallory.client.from("profiles").select("id, resume_text, resume_parsed");
    check("only own profile is visible", !r.error && rows(r) === 1 && r.data?.[0]?.id === mallory.id, `${rows(r)} rows`);
    r = await mallory.client.from("profiles").update({ resume_parsed: { hacked: true } }).eq("id", alice.id).select("id");
    check("cannot overwrite another user's parsed resume", !r.error && rows(r) === 0, r.error?.message ?? `${rows(r)} rows`);
    r = await mallory.client.from("outreach").select("id").eq("user_id", alice.id);
    check("cannot read another user's outreach", !r.error && rows(r) === 0, `${rows(r)} rows`);
    r = await mallory.client.from("email_drafts").update({ subject: "pwned" }).eq("id", ad.data?.id ?? "").select("id");
    check("cannot edit another user's draft", !r.error && rows(r) === 0, r.error?.message ?? `${rows(r)} rows`);
    r = await mallory.client.from("email_drafts").select("id");
    check("cannot read another user's drafts", !r.error && rows(r) === 0, `${rows(r)} rows`);
    r = await mallory.client.from("outreach").update({ notes: "hacked" }).eq("id", ao.data?.id).select("id");
    check("cannot update another user's outreach", !r.error && rows(r) === 0, r.error?.message ?? `${rows(r)} rows`);
    r = await mallory.client.from("outreach").insert({ user_id: alice.id, founder_id: founderId });
    check("cannot insert outreach as another user", Boolean(r.error), r.error?.message);
    if (!ad.data?.id) throw new Error("Setup failed: victim draft was not created");
    r = await mallory.client.from("email_sends").insert({ draft_id: ad.data.id, mode: "simulated", status: "succeeded" });
    check("cannot log a send on another user's draft", Boolean(r.error), r.error?.message);
    r = await mallory.client.from("activity_events").select("id").eq("user_id", alice.id);
    check("cannot read another user's activity", !r.error && rows(r) === 0, `${rows(r)} rows`);

    // --- Send log & activity integrity (Phase 6) ---------------------------------
    // Send logs are written only by the server after a real delivery.
    r = await alice.client.from("email_sends").insert({ draft_id: ad.data.id, mode: "test_to_self", recipient: "a@b.co", provider: "mailpit", status: "succeeded" });
    check("cannot record a 'succeeded' send even on own draft", Boolean(r.error), r.error?.message ?? "inserted!");
    r = await alice.client.from("activity_events").insert({ user_id: alice.id, outreach_id: ao.data?.id, type: "email_sent", meta: {} });
    check("cannot log an email_sent event from the client", Boolean(r.error), r.error?.message ?? "inserted!");
    const mOutreach = await mallory.client.from("outreach").insert({ founder_id: founderId, status: "discovered" }).select("id").single();
    r = await mallory.client.from("activity_events").insert({ user_id: mallory.id, outreach_id: ao.data?.id, type: "note_added", meta: {} });
    check("cannot attach activity to another user's outreach", Boolean(r.error), r.error?.message ?? "inserted!");
    r = await alice.client.from("activity_events").insert({ user_id: alice.id, outreach_id: ao.data?.id, type: "follow_up_set", meta: { follow_up_at: "2026-12-31" } });
    check("can log a follow-up on own outreach", !r.error, r.error?.message);
    r = await admin.from("email_sends").insert({ user_id: alice.id, draft_id: ad.data.id, mode: "test_to_self", recipient: "a@b.co", status: "succeeded" });
    check("DB rejects a test send without a provider", Boolean(r.error), r.error?.message ?? "inserted!");
    r = await admin.from("email_sends").insert({ user_id: alice.id, draft_id: ad.data.id, mode: "test_to_self", recipient: "a@b.co", provider: "mailpit", status: "succeeded" });
    check("server (service role) can record a test send", !r.error, r.error?.message);
    r = await mallory.client.from("email_sends").select("id").eq("user_id", alice.id);
    check("cannot read another user's send log", !r.error && rows(r) === 0, r.error?.message ?? `${rows(r)} rows`);
    if (mOutreach.data?.id) await mallory.client.from("outreach").delete().eq("id", mOutreach.data.id);

    // --- Column grants & constraints --------------------------------------------
    r = await mallory.client.from("profiles").update({ is_demo: true }).eq("id", mallory.id);
    check("cannot set is_demo on own profile", Boolean(r.error), r.error?.message);
    r = await mallory.client.from("profiles").update({ resume_parsed: { a: 1 }, resume_text: null }).eq("id", mallory.id);
    check("DB rejects parsed resume without resume text", Boolean(r.error), r.error?.message);
    r = await mallory.client.from("profiles").update({ resume_text: "x", resume_parsed: [1, 2] }).eq("id", mallory.id);
    check("DB rejects non-object parsed resume", Boolean(r.error), r.error?.message);
    r = await mallory.client.from("profiles").update({ resume_filename: "x".repeat(300) }).eq("id", mallory.id);
    check("DB rejects over-long resume filename", Boolean(r.error), r.error?.message);
    const mo = await mallory.client.from("outreach").insert({ founder_id: founderId, status: "shortlisted" }).select("id").single();
    r = await mallory.client.from("outreach").update({ status: "sent" }).eq("id", mo.data?.id);
    check("DB rejects status 'sent' without a send label", Boolean(r.error), r.error?.message);
    r = await mallory.client.from("outreach").insert({ founder_id: founderId });
    check("DB rejects duplicate outreach for same founder", Boolean(r.error), r.error?.message);

    // --- Catalog is read-only and private to signed-in users ---------------------
    r = await mallory.client
      .from("founders")
      .insert({ startup_id: startupId, full_name: "Fake", designation: "CEO", source_urls: ["https://x.y"], record_type: "verified", last_verified_at: "2026-01-01" });
    check("cannot insert founders", Boolean(r.error), r.error?.message);
    r = await mallory.client.from("startups").update({ name: "pwned" }).eq("id", startupId).select("id");
    check("cannot update startups", Boolean(r.error) || rows(r) === 0, r.error?.message ?? `${rows(r)} rows`);
    r = await anon.from("startups").select("id");
    check("anonymous cannot read catalog", Boolean(r.error) || rows(r) === 0, r.error?.message ?? `${rows(r)} rows`);
    r = await anon.from("profiles").select("id");
    check("anonymous cannot read profiles", Boolean(r.error) || rows(r) === 0, r.error?.message ?? `${rows(r)} rows`);

    // --- Match snapshots ---------------------------------------------------------
    const matchRow = (userId: string, score = 50) => ({
      user_id: userId,
      startup_id: startupId,
      founder_id: founderId,
      score,
      confidence: "medium",
      coverage: 0.5,
      components: [{}, {}, {}, {}, {}, {}],
      reasons: [],
      missing: [],
      weights: { skills: 1 },
      algorithm_version: "test",
      input_hash: "a".repeat(64),
    });
    const am = await alice.client.from("matches").insert(matchRow(alice.id)).select("id").single();
    check("user can save own match snapshot", !am.error, am.error?.message);
    const mm = await mallory.client.from("matches").select("id").eq("user_id", alice.id);
    check("cannot read another user's match snapshots", !mm.error && rows(mm) === 0, mm.error?.message ?? `${rows(mm)} rows`);
    const mi = await mallory.client.from("matches").insert({ ...matchRow(alice.id), founder_id: null });
    check("cannot save a match snapshot as another user", Boolean(mi.error), mi.error?.message ?? "inserted!");
    const mu = await mallory.client.from("matches").update({ score: 1 }).eq("id", am.data?.id ?? "").select("id");
    check("cannot change another user's match score", !mu.error && rows(mu) === 0, mu.error?.message ?? `${rows(mu)} rows`);
    const md = await alice.client.from("matches").insert(matchRow(alice.id, 60));
    check("DB rejects a second snapshot for the same founder", Boolean(md.error), md.error?.message ?? "inserted!");
    const mb = await alice.client.from("matches").insert({ ...matchRow(alice.id, 101), founder_id: null });
    check("DB rejects a score above 100", Boolean(mb.error), mb.error?.message ?? "inserted!");
    const ma = await anon.from("matches").select("id");
    check("anonymous cannot read match snapshots", Boolean(ma.error) || rows(ma) === 0, ma.error?.message ?? `${rows(ma)} rows`);

    // --- Catalog provenance constraints (enforced even for the service role) ---
    const real = await admin.from("founders").select("startup_id, full_name").neq("record_type", "sample").limit(1).single();
    if (real.error) throw new Error(`No researched founder to test against; run pnpm catalog:import (${real.error.message})`);
    const base = {
      startup_id: real.data.startup_id,
      designation: "CEO",
      source_urls: ["https://example.com/"],
      record_type: "verified" as const,
      last_verified_at: "2026-01-01",
    };
    const testNames = ["Constraint Test A", "Constraint Test B"];
    try {
      const a = await admin.from("founders").insert({ ...base, full_name: testNames[0], email_status: "not_available" });
      check("DB rejects 'no public email' without a recorded check", Boolean(a.error), a.error?.message ?? "inserted!");
      const b = await admin.from("founders").insert({ ...base, full_name: testNames[1], linkedin_url: "https://www.linkedin.com/in/x/" });
      check("DB rejects a LinkedIn URL without the page that links it", Boolean(b.error), b.error?.message ?? "inserted!");
      const c = await admin.from("founders").insert({ ...base, full_name: real.data.full_name });
      check("DB rejects the same founder twice at one startup", Boolean(c.error), c.error?.message ?? "inserted!");
    } finally {
      await admin.from("founders").delete().in("full_name", testNames);
    }

    // --- Storage -------------------------------------------------------------
    r = await alice.client.storage.from("resumes").upload(`${alice.id}/resume.pdf`, PDF, { upsert: true });
    check("user can upload into own resume folder", !r.error, r.error?.message);
    const dl = await mallory.client.storage.from("resumes").download(`${alice.id}/resume.pdf`);
    check("cannot download another user's resume", Boolean(dl.error), dl.error?.message ?? "downloaded!");
    r = await mallory.client.storage.from("resumes").upload(`${alice.id}/evil.pdf`, PDF);
    check("cannot upload into another user's folder", Boolean(r.error), r.error?.message);
    const anonDl = await anon.storage.from("resumes").download(`${alice.id}/resume.pdf`);
    check("anonymous cannot download resumes", Boolean(anonDl.error), anonDl.error?.message ?? "downloaded!");
  } finally {
    for (const id of created) {
      await admin.storage.from("resumes").remove([`${id}/resume.pdf`]);
      await admin.auth.admin.deleteUser(id);
    }
  }

  for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.detail && !r.ok ? `  — ${r.detail}` : ""}`);
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  if (failed) process.exitCode = 1;
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
