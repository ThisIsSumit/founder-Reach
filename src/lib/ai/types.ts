import type { z } from "zod";

export type GenerateJsonOptions<T> = {
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
  /** JSON Schema passed to providers that support constrained output. */
  jsonSchema?: Record<string, unknown>;
  timeoutMs?: number;
  temperature?: number;
};

export type AiResult<T> = { ok: true; data: T; model: string } | { ok: false; error: string };

/** Provider abstraction: swap Ollama for another backend without touching callers. */
export interface AIProvider {
  readonly name: string;
  readonly model: string;
  isAvailable(): Promise<boolean>;
  generateJson<T>(opts: GenerateJsonOptions<T>): Promise<AiResult<T>>;
}
