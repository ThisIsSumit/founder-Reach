import { z } from "zod";
import { CITIES, INDUSTRIES, SIZE_BANDS, STAGES } from "@/lib/constants";

/** URL search params for /discover. Invalid values are dropped, never fatal. */
export const discoverFiltersSchema = z.object({
  q: z.string().trim().max(80).optional().catch(undefined),
  industry: z.enum(INDUSTRIES).optional().catch(undefined),
  stage: z.enum(STAGES.map((s) => s.value) as [string, ...string[]]).optional().catch(undefined),
  city: z.enum(CITIES).optional().catch(undefined),
  size: z.enum(SIZE_BANDS).optional().catch(undefined),
  /** "1" includes the fictional sample records used by the demo account. Hidden by default. */
  samples: z.enum(["1"]).optional().catch(undefined),
  /** Defaults to best match when the profile has something to compare, otherwise name. */
  sort: z.enum(["match", "name"]).optional().catch(undefined),
});
export type DiscoverFilters = z.infer<typeof discoverFiltersSchema>;
