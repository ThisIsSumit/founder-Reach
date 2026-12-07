import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { discoverFiltersSchema, type DiscoverFilters } from "@/lib/validation/discover";
import type { Founder, FounderWithStartup, Startup } from "@/lib/types";
import { sanitizeSearch } from "@/lib/text";

export { discoverFiltersSchema, type DiscoverFilters };

export type StartupWithFounders = Startup & { founders: Founder[] };

export async function listStartups(filters: DiscoverFilters): Promise<StartupWithFounders[]> {
  const supabase = await createClient();
  let query = supabase
    .from("startups")
    .select("*, founders(*)")
    .order("record_type", { ascending: true })
    .order("name", { ascending: true })
    .limit(100);

  if (!filters.samples) query = query.neq("record_type", "sample");
  if (filters.industry) query = query.eq("industry", filters.industry);
  if (filters.stage) query = query.eq("stage", filters.stage as Startup["stage"] & string);
  if (filters.city) query = query.eq("hq_city", filters.city);
  if (filters.size) query = query.eq("size_band", filters.size);
  const q = filters.q ? sanitizeSearch(filters.q) : "";
  if (q) {
    // Values are double-quoted so spaces and dots are treated literally.
    query = query.or(`name.ilike."%${q}%",description.ilike."%${q}%",industry.ilike."%${q}%"`);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Could not load startups: ${error.message}`);
  return (data ?? []) as unknown as StartupWithFounders[];
}

export async function getStartupBySlug(slug: string): Promise<StartupWithFounders | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("startups").select("*, founders(*)").eq("slug", slug).maybeSingle();
  if (error) throw new Error(`Could not load startup: ${error.message}`);
  return (data as unknown as StartupWithFounders | null) ?? null;
}

export async function getFounder(id: string): Promise<FounderWithStartup | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("founders")
    .select("*, startup:startups(*)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not load founder: ${error.message}`);
  return (data as unknown as FounderWithStartup | null) ?? null;
}

export async function getCatalogCounts() {
  const supabase = await createClient();
  const [startups, founders, verified] = await Promise.all([
    supabase.from("startups").select("id", { count: "exact", head: true }),
    supabase.from("founders").select("id", { count: "exact", head: true }),
    supabase.from("founders").select("id", { count: "exact", head: true }).eq("record_type", "verified"),
  ]);
  for (const r of [startups, founders, verified]) if (r.error) throw new Error(r.error.message);
  return { startups: startups.count ?? 0, founders: founders.count ?? 0, verifiedFounders: verified.count ?? 0 };
}
