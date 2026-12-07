import "server-only";
import { z } from "zod";

/** Server-only env. Importing this from a Client Component fails the build. */
const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20).optional(),
  DEMO_USER_EMAIL: z.email().optional(),
  DEMO_USER_PASSWORD: z.string().min(8).optional(),
  /** gemini (hosted, needs GEMINI_API_KEY) | ollama (local) | template (no AI, deterministic only) */
  AI_PROVIDER: z.enum(["gemini", "ollama", "template"]).default("gemini"),
  GEMINI_API_KEY: z.string().min(10).optional(),
  GEMINI_MODEL: z.string().regex(/^[a-z0-9.-]+$/, "Model id like gemini-3.5-flash-lite").default("gemini-3.5-flash-lite"),
  OLLAMA_BASE_URL: z.url().default("http://127.0.0.1:11434"),
  OLLAMA_MODEL: z.string().default("qwen2.5:7b-instruct"),
  /** Test-send-to-self delivery: mailpit (local sandbox) | resend (needs RESEND_API_KEY) | none */
  EMAIL_PROVIDER: z.enum(["mailpit", "resend", "none"]).default("none"),
  MAILPIT_URL: z.url().default("http://127.0.0.1:54324"),
  RESEND_API_KEY: z.string().min(10).optional(),
  EMAIL_FROM: z.string().min(3).max(200).default("FoundrReach Test <test@foundrreach.local>"),
  /** Max test sends per user per hour. */
  TEST_SEND_HOURLY_LIMIT: z.coerce.number().int().min(1).max(100).default(10),
  /** Public contact address shown on /privacy. Unset = the page says none is published yet. */
  CONTACT_EMAIL: z.email().optional(),
});

export const serverEnv = serverSchema.parse({
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || undefined,
  DEMO_USER_EMAIL: process.env.DEMO_USER_EMAIL || undefined,
  DEMO_USER_PASSWORD: process.env.DEMO_USER_PASSWORD || undefined,
  AI_PROVIDER: process.env.AI_PROVIDER || undefined,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || undefined,
  GEMINI_MODEL: process.env.GEMINI_MODEL || undefined,
  OLLAMA_BASE_URL: process.env.OLLAMA_BASE_URL || undefined,
  OLLAMA_MODEL: process.env.OLLAMA_MODEL || undefined,
  EMAIL_PROVIDER: process.env.EMAIL_PROVIDER || undefined,
  MAILPIT_URL: process.env.MAILPIT_URL || undefined,
  RESEND_API_KEY: process.env.RESEND_API_KEY || undefined,
  EMAIL_FROM: process.env.EMAIL_FROM || undefined,
  TEST_SEND_HOURLY_LIMIT: process.env.TEST_SEND_HOURLY_LIMIT || undefined,
  CONTACT_EMAIL: process.env.CONTACT_EMAIL || undefined,
});

export const isDemoConfigured = Boolean(serverEnv.DEMO_USER_EMAIL && serverEnv.DEMO_USER_PASSWORD);
