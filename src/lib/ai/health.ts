import "server-only";
import { serverEnv } from "@/lib/server-env";
import { GEMINI_API_BASE } from "./gemini";

export type AiHealth =
  | { status: "ready"; provider: "gemini" | "ollama"; model: string }
  | { status: "missing_key"; provider: "gemini"; model: string }
  | { status: "error"; provider: "gemini"; model: string; message: string }
  | { status: "model_missing"; provider: "ollama"; model: string; available: string[] }
  | { status: "unreachable"; provider: "gemini" | "ollama"; target: string }
  | { status: "template_only" };

/** Checks whether the configured AI provider can be used. Never throws; costs no tokens. */
export async function checkAiHealth(): Promise<AiHealth> {
  if (serverEnv.AI_PROVIDER === "template") return { status: "template_only" };
  if (serverEnv.AI_PROVIDER === "gemini") return checkGemini();
  return checkOllama();
}

async function checkGemini(): Promise<AiHealth> {
  const { GEMINI_API_KEY: key, GEMINI_MODEL: model } = serverEnv;
  if (!key) return { status: "missing_key", provider: "gemini", model };
  try {
    // Model metadata lookup: validates both the key and the model id without generating anything.
    const res = await fetch(`${GEMINI_API_BASE}/models/${encodeURIComponent(model)}`, {
      headers: { "x-goog-api-key": key },
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (res.ok) return { status: "ready", provider: "gemini", model };
    const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    return { status: "error", provider: "gemini", model, message: `HTTP ${res.status}: ${(body.error?.message ?? "request failed").slice(0, 160)}` };
  } catch {
    return { status: "unreachable", provider: "gemini", target: "generativelanguage.googleapis.com" };
  }
}

async function checkOllama(): Promise<AiHealth> {
  const { OLLAMA_BASE_URL: baseUrl, OLLAMA_MODEL: model } = serverEnv;
  try {
    const res = await fetch(`${baseUrl}/api/tags`, { signal: AbortSignal.timeout(1500), cache: "no-store" });
    if (!res.ok) return { status: "unreachable", provider: "ollama", target: baseUrl };
    const body = (await res.json()) as { models?: { name: string }[] };
    const available = (body.models ?? []).map((m) => m.name);
    const has = available.some((n) => n === model || n === `${model}:latest`);
    return has ? { status: "ready", provider: "ollama", model } : { status: "model_missing", provider: "ollama", model, available };
  } catch {
    return { status: "unreachable", provider: "ollama", target: baseUrl };
  }
}
