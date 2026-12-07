import "server-only";
import { serverEnv } from "@/lib/server-env";
import { GeminiProvider } from "./gemini";
import { OllamaProvider } from "./ollama";
import type { AIProvider } from "./types";

/**
 * Returns a ready AI provider, or null when AI is disabled/unconfigured/unreachable.
 * Callers must always have a deterministic fallback for the null case.
 */
export async function getAIProvider(): Promise<AIProvider | null> {
  let provider: AIProvider | null = null;
  if (serverEnv.AI_PROVIDER === "gemini" && serverEnv.GEMINI_API_KEY) {
    provider = new GeminiProvider(serverEnv.GEMINI_API_KEY, serverEnv.GEMINI_MODEL);
  } else if (serverEnv.AI_PROVIDER === "ollama") {
    provider = new OllamaProvider(serverEnv.OLLAMA_BASE_URL, serverEnv.OLLAMA_MODEL);
  }
  return provider && (await provider.isAvailable()) ? provider : null;
}

/** Name of the external service that may receive user text, for disclosure in the UI. */
export function aiProcessorLabel(): string | null {
  if (serverEnv.AI_PROVIDER === "gemini" && serverEnv.GEMINI_API_KEY) return "Google Gemini";
  return null; // Ollama runs on our own server; template mode sends nothing anywhere.
}

export type { AIProvider } from "./types";
