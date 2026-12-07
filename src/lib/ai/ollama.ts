import type { AIProvider, AiResult, GenerateJsonOptions } from "./types";

/** Talks to a local Ollama server over HTTP. Server-side only; no API keys involved. */
export class OllamaProvider implements AIProvider {
  readonly name = "ollama";
  constructor(
    private readonly baseUrl: string,
    readonly model: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async isAvailable(): Promise<boolean> {
    try {
      const res = await this.fetchImpl(`${this.baseUrl}/api/tags`, { signal: AbortSignal.timeout(1500), cache: "no-store" });
      if (!res.ok) return false;
      const body = (await res.json()) as { models?: { name: string }[] };
      return (body.models ?? []).some((m) => m.name === this.model || m.name === `${this.model}:latest`);
    } catch {
      return false;
    }
  }

  async generateJson<T>(opts: GenerateJsonOptions<T>): Promise<AiResult<T>> {
    try {
      const res = await this.fetchImpl(`${this.baseUrl}/api/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: AbortSignal.timeout(opts.timeoutMs ?? 45000),
        body: JSON.stringify({
          model: this.model,
          stream: false,
          format: opts.jsonSchema ?? "json",
          options: { temperature: opts.temperature ?? 0 },
          messages: [
            { role: "system", content: opts.system },
            { role: "user", content: opts.prompt },
          ],
        }),
      });
      if (!res.ok) return { ok: false, error: `Ollama returned HTTP ${res.status}` };
      const body = (await res.json()) as { message?: { content?: string } };
      const content = body.message?.content ?? "";
      let json: unknown;
      try {
        json = JSON.parse(content);
      } catch {
        return { ok: false, error: "Model output was not valid JSON" };
      }
      const parsed = opts.schema.safeParse(json);
      if (!parsed.success) return { ok: false, error: `Model output failed validation: ${parsed.error.issues[0]?.message ?? ""}` };
      return { ok: true, data: parsed.data, model: `ollama:${this.model}` };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "Ollama request failed" };
    }
  }
}
