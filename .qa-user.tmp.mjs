import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { writeFileSync, readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
config({ path: ".env.local", quiet: true });
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const F = "C:/Users/sumit/AppData/Local/Temp/claude/s/730318223212/scratchpad/cloud-user.json";
const mode = process.argv[2];
if (mode === "create") {
  const email = `qa-cloud+${Date.now()}@test.foundrreach.dev`, password = randomBytes(12).toString("base64url");
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  writeFileSync(F, JSON.stringify({ id: data.user.id, email, password }));
  console.log("created throwaway user", data.user.id);
} else if (mode === "inspect") {
  const { id } = JSON.parse(readFileSync(F, "utf8"));
  const q = async (t, sel = "*") => (await admin.from(t).select(sel).eq("user_id", id));
  const prof = await admin.from("user_profiles").select("full_name, skills, onboarding_completed_at, resume_path").eq("user_id", id).maybeSingle();
  const files = await admin.storage.from("resumes").list(id);
  const out = await q("outreach", "status, founder_id");
  const drafts = await q("email_drafts", "version, generator, subject");
  const sends = await q("email_sends", "mode, provider, status");
  const acts = await q("activity_events", "type");
  console.log(JSON.stringify({ profile: prof.data ?? prof.error, resumeFiles: files.data?.map((f) => f.name) ?? files.error, outreach: out.data ?? out.error, drafts: drafts.data ?? drafts.error, sends: sends.data ?? sends.error, activity: acts.data?.map((a) => a.type) ?? acts.error }, null, 1));
} else if (mode === "delete") {
  const { id } = JSON.parse(readFileSync(F, "utf8"));
  const files = await admin.storage.from("resumes").list(id);
  if (files.data?.length) await admin.storage.from("resumes").remove(files.data.map((f) => `${id}/${f.name}`));
  const { error } = await admin.auth.admin.deleteUser(id);
  console.log(error ? `delete failed: ${error.message}` : "deleted throwaway user and resume files");
}
