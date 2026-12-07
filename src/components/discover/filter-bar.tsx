"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CITIES, INDUSTRIES, SIZE_BANDS, STAGES } from "@/lib/constants";

const ALL = "__all";

type FilterKey = "industry" | "stage" | "city" | "size";

const FILTERS: { key: FilterKey; label: string; all: string; options: { value: string; label: string }[] }[] = [
  { key: "industry", label: "Industry", all: "All industries", options: INDUSTRIES.map((v) => ({ value: v, label: v })) },
  { key: "stage", label: "Stage", all: "All stages", options: STAGES },
  { key: "city", label: "Location", all: "All locations", options: CITIES.map((v) => ({ value: v, label: v })) },
  { key: "size", label: "Company size", all: "All company sizes", options: SIZE_BANDS.map((v) => ({ value: v, label: `${v} people` })) },
];

const SORTS = [
  { value: "match", label: "Sort: best match" },
  { value: "name", label: "Sort: name (A–Z)" },
];

export function FilterBar({ defaultSort = "match" }: { defaultSort?: "match" | "name" }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");

  const update = (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  };

  // Debounce free-text search.
  useEffect(() => {
    const current = params.get("q") ?? "";
    if (q.trim() === current) return;
    const t = setTimeout(() => update("q", q.trim() || null), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const activeCount = FILTERS.filter((f) => params.get(f.key)).length + (params.get("q") ? 1 : 0);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by company, industry or description"
          aria-label="Search startups"
          className="h-10 bg-card pl-9"
          maxLength={80}
        />
        {pending ? (
          <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" aria-label="Loading" />
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
        {FILTERS.map((f) => (
          <Select key={f.key} value={params.get(f.key) ?? ALL} onValueChange={(v) => update(f.key, v === ALL ? null : v)}>
            <SelectTrigger className="w-full bg-card" aria-label={f.label}>
              <SelectValue placeholder={f.label} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{f.all}</SelectItem>
              {f.options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ))}
        <Select value={params.get("sort") ?? defaultSort} onValueChange={(v) => update("sort", v === defaultSort ? null : v)}>
          <SelectTrigger className="w-full bg-card" aria-label="Sort results">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORTS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {activeCount > 0 ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setQ("");
            startTransition(() => router.replace(pathname, { scroll: false }));
          }}
        >
          <X /> Clear {activeCount} filter{activeCount === 1 ? "" : "s"}
        </Button>
      ) : null}
    </div>
  );
}
