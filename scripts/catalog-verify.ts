/**
 * Re-checks every piece of evidence in data/catalog/startups.json against the live web.
 *
 *   pnpm catalog:verify
 *
 * For each evidence item, fetches source_url and checks the excerpt appears in the
 * page's visible text. For founder profile links, checks the `linked_from` page links
 * to them. Also checks each startup website responds. Writes
 * data/catalog/verification.json, which `pnpm catalog:import` uses to decide what to store.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { catalogSchema, checkKey, type Check, type VerificationReport } from "../src/lib/catalog/schema";
import { excerptFound, linkPresent, pageText } from "../src/lib/catalog/verify";

const DATA = "data/catalog/startups.json";
const REPORT = "data/catalog/verification.json";
// Generic client name; no personal details are sent to the sites we check.
const USER_AGENT = "Mozilla/5.0 (compatible; FoundrReachCatalogVerifier/1.0)";

type Page = { status: number | null; html: string; error?: string };

async function fetchPage(url: string): Promise<Page> {
  try {
    const res = await fetch(url, {
      headers: { "user-agent": USER_AGENT, accept: "text/html,application/xhtml+xml" },
      redirect: "follow",
      signal: AbortSignal.timeout(25000),
    });
    return { status: res.status, html: res.ok ? await res.text() : "" };
  } catch (e) {
    return { status: null, html: "", error: e instanceof Error ? e.message : String(e) };
  }
}

/** Fetch URLs with limited concurrency, at most once each. */
async function fetchAll(urls: string[], concurrency = 4): Promise<Map<string, Page>> {
  const out = new Map<string, Page>();
  const queue = [...new Set(urls)];
  let done = 0;
  async function worker() {
    for (let url = queue.shift(); url; url = queue.shift()) {
      out.set(url, await fetchPage(url));
      done++;
      if (done % 10 === 0) console.log(`  fetched ${done} pages…`);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  return out;
}

async function main() {
  const catalog = catalogSchema.parse(JSON.parse(readFileSync(DATA, "utf8")));
  const excerpts: { source_url: string; excerpt: string }[] = [];
  const links: { url: string; linked_from: string }[] = [];
  for (const s of catalog.startups) {
    excerpts.push(...s.evidence);
    for (const f of s.founders) {
      excerpts.push(...f.evidence);
      for (const l of [f.linkedin, f.website]) if (l) links.push(l);
    }
  }
  const websites = catalog.startups.map((s) => s.website);

  const sourceUrls = [...excerpts.map((e) => e.source_url), ...links.map((l) => l.linked_from)];
  console.log(`Checking ${excerpts.length} excerpts and ${links.length} profile links across ${new Set(sourceUrls).size} pages, plus ${websites.length} websites.`);
  const pages = await fetchAll([...sourceUrls, ...websites]);

  const textCache = new Map<string, string>();
  const textOf = (url: string) => {
    if (!textCache.has(url)) textCache.set(url, pageText(pages.get(url)?.html ?? ""));
    return textCache.get(url)!;
  };

  const checks: Check[] = [];
  const seen = new Set<string>();
  for (const { source_url, excerpt } of excerpts) {
    const key = checkKey(source_url, excerpt);
    if (seen.has(key)) continue;
    seen.add(key);
    const page = pages.get(source_url)!;
    if (page.status === null) checks.push({ source_url, excerpt, ok: false, reason: "fetch_failed", status: null });
    else if (page.status >= 400) checks.push({ source_url, excerpt, ok: false, reason: "http_error", status: page.status });
    else {
      const ok = excerptFound(excerpt, textOf(source_url));
      checks.push({ source_url, excerpt, ok, reason: ok ? "found" : "not_found", status: page.status });
    }
  }
  for (const { url, linked_from } of links) {
    const page = pages.get(linked_from)!;
    const ok = page.status !== null && page.status < 400 && linkPresent(url, page.html);
    checks.push({ source_url: linked_from, excerpt: url, ok, reason: ok ? "link_found" : "link_not_found", status: page.status });
  }

  const report: VerificationReport = {
    checked_at: new Date().toISOString().slice(0, 10),
    checks,
    // Any HTTP response (even 403 from bot protection) shows the domain is live.
    websites: websites.map((url) => {
      const p = pages.get(url)!;
      return { url, ok: p.status !== null && p.status < 500, status: p.status };
    }),
  };
  writeFileSync(REPORT, `${JSON.stringify(report, null, 2)}\n`);

  const failed = checks.filter((c) => !c.ok);
  console.log(`\n${checks.length - failed.length}/${checks.length} checks passed; ${report.websites.filter((w) => w.ok).length}/${websites.length} websites reachable.`);
  for (const c of failed) console.log(`  ✗ [${c.reason}${c.status ? ` ${c.status}` : ""}] ${c.source_url}\n      "${c.excerpt.slice(0, 90)}"`);
  for (const w of report.websites.filter((x) => !x.ok)) console.log(`  ✗ website ${w.url} (${w.status ?? "no response"})`);
  console.log(`\nWrote ${REPORT}`);
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
