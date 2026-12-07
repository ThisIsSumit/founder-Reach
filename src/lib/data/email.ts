import "server-only";
import { requireProfile } from "@/lib/auth";
import { getFounder } from "@/lib/data/catalog";
import { buildEmailContext, type EmailContext } from "@/lib/email";
import { profileIsEmpty, scoreMatch } from "@/lib/matching";
import type { FounderWithStartup } from "@/lib/types";

/**
 * The fact sheet for one email, built on the server from the signed-in user's
 * saved profile and the catalog. Never accepts profile or founder facts from the client.
 */
export async function loadEmailContext(founderId: string): Promise<{ ctx: EmailContext; founder: FounderWithStartup } | null> {
  const { profile } = await requireProfile();
  const founder = await getFounder(founderId);
  if (!founder) return null;
  const match = scoreMatch(profile, founder.startup, founder);
  return { ctx: buildEmailContext(profile, founder, profileIsEmpty(match) ? null : match), founder };
}
