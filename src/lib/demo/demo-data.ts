import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * Demo account content. The profile is FICTIONAL (clearly flagged with is_demo
 * and a "Demo" label in the UI). Pipeline rows only reference SAMPLE founders,
 * and the one "sent" item is a labelled simulated send — no email exists.
 *
 * Shared by scripts/seed-demo.ts and the "Reset demo data" server action.
 * Must be called with a service-role client.
 */
export const DEMO_PROFILE = {
  full_name: "Riya Sharma",
  headline: "Final-year B.Tech CSE student · full-stack & applied ML",
  location: "Pune, Maharashtra",
  linkedin_url: null,
  github_url: null,
  portfolio_url: null,
  education: [
    { institution: "Sample Institute of Technology, Pune", degree: "B.Tech", field: "Computer Science", start: "2022", end: "2026" },
  ],
  experience: [
    {
      company: "Sample Fintech Pvt Ltd",
      role: "Software Engineering Intern",
      start: "May 2025",
      end: "Jul 2025",
      summary: "Built a React + TypeScript dashboard for payment reconciliation reports backed by PostgreSQL.",
    },
  ],
  projects: [
    {
      name: "Krishi Price Bot",
      description: "WhatsApp bot that sends daily mandi prices in Marathi using a Python scraper and a small NLP pipeline.",
      tech: ["python", "nlp", "fastapi"],
      url: null,
    },
    {
      name: "PR Preview CLI",
      description: "Open-source CLI that spins up Docker-based preview environments for pull requests.",
      tech: ["go", "docker", "kubernetes"],
      url: null,
    },
  ],
  skills: ["typescript", "react", "next.js", "postgresql", "python", "go", "docker", "kubernetes", "nlp"],
  achievements: ["Smart India Hackathon 2024 finalist (sample)"],
  interests: ["developer tools", "fintech", "indic languages", "open source"],
  target_roles: ["Software Engineering Intern", "Full-stack Intern"],
  preferred_industries: ["Fintech", "Developer Tools", "Artificial Intelligence"],
  preferred_stages: ["pre_seed", "seed", "series_a"] as Database["public"]["Enums"]["startup_stage"][],
  preferred_locations: ["Bengaluru", "Pune", "Remote"],
  preferred_company_sizes: ["1-10", "11-50"] as Database["public"]["Enums"]["size_band"][],
  field_sources: {},
  onboarding_step: 4,
  is_demo: true,
};

type Admin = SupabaseClient<Database>;

async function founderIdByName(admin: Admin, name: string) {
  const { data, error } = await admin
    .from("founders")
    .select("id")
    .eq("full_name", name)
    .eq("record_type", "sample")
    .single();
  if (error) throw new Error(`Sample founder "${name}" not found: ${error.message}`);
  return data.id;
}

export async function resetDemoData(admin: Admin, userId: string) {
  // Wipe the demo user's CRM data (drafts/sends/events cascade from outreach).
  const del = await admin.from("outreach").delete().eq("user_id", userId);
  if (del.error) throw new Error(del.error.message);
  const delEvents = await admin.from("activity_events").delete().eq("user_id", userId);
  if (delEvents.error) throw new Error(delEvents.error.message);

  const prof = await admin
    .from("profiles")
    .update({ ...DEMO_PROFILE, onboarding_completed_at: new Date().toISOString(), resume_path: null, resume_text: null, resume_uploaded_at: null })
    .eq("id", userId);
  if (prof.error) throw new Error(prof.error.message);

  const inDays = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  };

  const rows: Database["public"]["Tables"]["outreach"]["Insert"][] = [
    { user_id: userId, founder_id: await founderIdByName(admin, "Rohan Patil"), status: "discovered" },
    {
      user_id: userId,
      founder_id: await founderIdByName(admin, "Meera Iyer"),
      status: "shortlisted",
      notes: "Strong overlap with my reconciliation-dashboard internship.",
      follow_up_at: inDays(0),
    },
    { user_id: userId, founder_id: await founderIdByName(admin, "Vikram Nair"), status: "draft" },
    { user_id: userId, founder_id: await founderIdByName(admin, "Priya Menon"), status: "ready_to_send" },
    {
      user_id: userId,
      founder_id: await founderIdByName(admin, "Farhan Qureshi"),
      status: "sent",
      sent_via: "simulated",
      sent_at: new Date().toISOString(),
      follow_up_at: inDays(5),
      notes: "Simulated send for the demo — nothing was emailed.",
    },
  ];
  const ins = await admin.from("outreach").insert(rows).select("id, founder_id, status");
  if (ins.error) throw new Error(ins.error.message);

  const draftFor = async (status: string, subject: string, body: string) => {
    const o = ins.data.find((r) => r.status === status)!;
    const { data, error } = await admin
      .from("email_drafts")
      .insert({
        user_id: userId,
        outreach_id: o.id,
        subject,
        body,
        word_count: body.trim().split(/\s+/).length,
        generator: "manual",
        version: 1,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return data.id;
  };

  await draftFor(
    "draft",
    "PR preview environments — a student who built a small version",
    "Hi Vikram,\n\nI'm Riya, a final-year CS student in Pune. I recently built PR Preview CLI, a small open-source tool that spins up Docker-based preview environments for pull requests, so Dockline's approach on Kubernetes caught my attention. Cleaning up stale environments was the hardest part of my version.\n\nI'd love to learn how you think about environment cleanup and cost at scale, and whether there is room for an intern on the platform team this summer.\n\nWould you be open to a 15-minute chat next week?\n\nThanks,\nRiya",
  );
  await draftFor(
    "ready_to_send",
    "Indic NLP and model serving — internship enquiry",
    "Hi Priya,\n\nI'm Riya, a final-year CS student. I built Krishi Price Bot, a WhatsApp bot that sends daily mandi prices in Marathi using a small NLP pipeline, and serving it cheaply was the hardest part. I mostly work in Python and FastAPI.\n\nBhasha AI's focus on Indian-language models is exactly the area I want to work in. I'd be glad to contribute to tooling around model serving as an intern.\n\nWould you have 15 minutes in the coming weeks for a short call?\n\nBest,\nRiya",
  );
  const sentDraft = await draftFor(
    "sent",
    "Speech models for Marathi — a student project question",
    "Hi Farhan,\n\nI'm Riya, a CS student who built a Marathi WhatsApp bot for mandi prices. Working with low-resource text made me curious about how Bhasha AI collects and evaluates data for languages like Marathi.\n\nI'm looking for an internship where I can work on Indian-language NLP, and your team's developer APIs are close to what I have been building. I mostly work in Python.\n\nWould you be open to a brief call to discuss whether there's a fit?\n\nThank you,\nRiya",
  );
  const send = await admin
    .from("email_sends")
    .insert({ user_id: userId, draft_id: sentDraft, mode: "simulated", recipient: null, status: "succeeded" });
  if (send.error) throw new Error(send.error.message);
}
