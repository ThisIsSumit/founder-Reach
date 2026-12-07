import "server-only";
import { createHash } from "node:crypto";
import { cache } from "react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ALGORITHM_VERSION, DEFAULT_WEIGHTS, profileIsEmpty, scoreMatch, type MatchResult } from "@/lib/matching";
import type { Founder, Profile, Startup } from "@/lib/types";
import type { Json } from "@/types/database";

type StartupRow = Startup & { founders: Founder[] };

export type MatchBook = {
  /** Founder-level results (company facts + founder-specific common ground). */
  byFounder: Map<string, MatchResult>;
  /** Company-level results (no founder), for every startup. */
  byStartup: Map<string, MatchResult>;
  /** Best result for a startup: the highest of its company-level and founder-level scores. */
  best: (startupId: string) => MatchResult | undefined;
  /** True when the profile has nothing to compare, so scores would be meaningless zeros. */
  profileEmpty: boolean;
  /** Set when snapshots could not be saved; scores shown are still correct for this request. */
  persistError: string | null;
};

/** Only the inputs the engine reads, in a fixed key order, so the hash changes exactly when the score can. */
function inputHash(profile: Profile, startup: StartupRow, founder: Founder | null) {
  const payload = {
    v: ALGORITHM_VERSION,
    w: DEFAULT_WEIGHTS,
    p: [
      profile.skills, profile.interests, profile.preferred_industries, profile.preferred_stages, profile.preferred_locations,
      profile.preferred_company_sizes, profile.education, profile.experience, profile.projects,
    ],
    s: [startup.id, startup.name, startup.industry, startup.tags, startup.description, startup.stage, startup.hq_city, startup.size_band, startup.source_url, startup.evidence],
    f: founder ? [founder.id, founder.full_name, founder.bio, founder.interests, founder.background, founder.evidence, founder.source_urls] : null,
  };
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

/**
 * Scores every catalog startup and founder for the signed-in user (deterministic,
 * a few milliseconds for the whole catalog) and saves a snapshot row for each one
 * whose inputs changed since the last save. Memoised per request.
 */
export const getMatchBook = cache(async (): Promise<MatchBook> => {
  const { user, profile } = await requireProfile();
  const supabase = await createClient();

  const [catalog, existing] = await Promise.all([
    supabase.from("startups").select("*, founders(*)"),
    supabase.from("matches").select("startup_id, founder_id, input_hash").eq("user_id", user.id),
  ]);
  if (catalog.error) throw new Error(`Could not load catalog for matching: ${catalog.error.message}`);
  if (existing.error) throw new Error(`Could not load saved matches: ${existing.error.message}`);
  const startups = (catalog.data ?? []) as unknown as StartupRow[];

  const byFounder = new Map<string, MatchResult>();
  const byStartup = new Map<string, MatchResult>();
  const stored = new Map(existing.data.map((r) => [`${r.startup_id}:${r.founder_id ?? ""}`, r.input_hash]));
  const changed: { result: MatchResult; hash: string }[] = [];

  for (const s of startups) {
    const entries: [Founder | null, MatchResult][] = [[null, scoreMatch(profile, s)], ...s.founders.map((f): [Founder, MatchResult] => [f, scoreMatch(profile, s, f)])];
    for (const [f, result] of entries) {
      if (f) byFounder.set(f.id, result);
      else byStartup.set(s.id, result);
      const hash = inputHash(profile, s, f);
      if (stored.get(`${s.id}:${f?.id ?? ""}`) !== hash) changed.push({ result, hash });
    }
  }

  let persistError: string | null = null;
  if (changed.length) {
    const rows = changed.map(({ result: r, hash }) => ({
      user_id: user.id,
      startup_id: r.startup_id,
      founder_id: r.founder_id,
      score: r.score,
      confidence: r.confidence,
      coverage: r.coverage,
      components: r.components as unknown as NonNullable<Json>,
      reasons: r.reasons as unknown as NonNullable<Json>,
      missing: r.missing as unknown as NonNullable<Json>,
      weights: r.weights as unknown as NonNullable<Json>,
      algorithm_version: r.algorithm_version,
      input_hash: hash,
      computed_at: new Date().toISOString(),
    }));
    const { error } = await supabase.from("matches").upsert(rows, { onConflict: "user_id,startup_id,founder_id" });
    if (error) {
      // Scores are recomputed on every request, so the page stays correct; surface the failure.
      persistError = error.message;
      console.error("[matches] could not save match snapshots:", error.message);
    }
  }

  const best = (startupId: string) => {
    const s = startups.find((x) => x.id === startupId);
    const candidates = [byStartup.get(startupId), ...(s?.founders ?? []).map((f) => byFounder.get(f.id))].filter(
      (r): r is MatchResult => Boolean(r),
    );
    return candidates.sort((a, b) => b.score - a.score)[0];
  };

  const any = byStartup.values().next().value;
  return { byFounder, byStartup, best, profileEmpty: any ? profileIsEmpty(any) : true, persistError };
});

/** Summary of the saved snapshots for the signed-in user (proves persistence; shown on My matches). */
export async function getMatchSnapshotInfo() {
  const { user } = await requireProfile();
  const supabase = await createClient();
  const { data, error, count } = await supabase
    .from("matches")
    .select("computed_at, algorithm_version", { count: "exact" })
    .eq("user_id", user.id)
    .order("computed_at", { ascending: false })
    .limit(1);
  if (error) throw new Error(`Could not read match snapshots: ${error.message}`);
  return { count: count ?? 0, lastComputedAt: data[0]?.computed_at ?? null, algorithmVersion: data[0]?.algorithm_version ?? null };
}
