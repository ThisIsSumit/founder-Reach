/**
 * Creates (or refreshes) the demo evaluator account and its sample data.
 * Usage: pnpm db:seed   (requires .env.local with SUPABASE_SERVICE_ROLE_KEY and DEMO_USER_*)
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/types/database";
import { resetDemoData } from "../src/lib/demo/demo-data";

config({ path: ".env.local" });

function required(name: string) {
  const v = process.env[name];
  if (!v) {
    console.error(`Missing env var ${name}. Copy .env.example to .env.local and fill it in.`);
    process.exit(1);
  }
  return v;
}

async function main() {
  const url = required("NEXT_PUBLIC_SUPABASE_URL");
  const serviceKey = required("SUPABASE_SERVICE_ROLE_KEY");
  const email = required("DEMO_USER_EMAIL");
  const password = required("DEMO_USER_PASSWORD");

  const admin = createClient<Database>(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  // Find or create the demo user.
  let userId: string | undefined;
  for (let page = 1; page < 50 && !userId; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    userId = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id;
    if (data.users.length < 200) break;
  }

  if (userId) {
    const { error } = await admin.auth.admin.updateUserById(userId, { password, email_confirm: true });
    if (error) throw error;
    console.log(`Demo user exists (${email}); password refreshed.`);
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: "Riya Sharma" },
    });
    if (error) throw error;
    userId = data.user.id;
    console.log(`Created demo user ${email}.`);
  }

  await resetDemoData(admin, userId);

  const { count: startups } = await admin.from("startups").select("id", { count: "exact", head: true });
  const { count: founders } = await admin.from("founders").select("id", { count: "exact", head: true });
  const { count: outreach } = await admin.from("outreach").select("id", { count: "exact", head: true }).eq("user_id", userId);
  console.log(`Catalog: ${startups} startups, ${founders} founders. Demo pipeline rows: ${outreach}.`);
}

main().catch((err) => {
  console.error("Seed failed:", err.message ?? err);
  process.exit(1);
});
