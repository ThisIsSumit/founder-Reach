import type { AIProvider, AiResult, GenerateJsonOptions } from "./types";

export const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  error?: { message?: string; status?: string };
};

/** Some models wrap JSON in a markdown fence even in JSON mode; strip it before parsing. */
function stripFence(s: string): string {
  const m = /^\s*```(?:json)?\s*([\s\S]*?)\s*```\s*$/.exec(s);
  return m ? m[1]! : s;
}

/**
 * Google Gemini over the REST `generateContent` endpoint. Server-side only:
 * the API key is sent in a header and never reaches the browser or logs.
 */
export class GeminiProvider implements AIProvider {
  readonly name = "gemini";
  constructor(
    private readonly apiKey: string,
    readonly model: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  /** Cheap local check; real failures surface from generateJson and fall back. */
  async isAvailable(): Promise<boolean> {
    return this.apiKey.length > 0;
  }

  async generateJson<T>(opts: GenerateJsonOptions<T>): Promise<AiResult<T>> {
    let res: Response;
    try {
      res = await this.fetchImpl(`${GEMINI_API_BASE}/models/${encodeURIComponent(this.model)}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": this.apiKey },
        signal: AbortSignal.timeout(opts.timeoutMs ?? 45000),
        cache: "no-store",
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: opts.system }] },
          contents: [{ role: "user", parts: [{ text: opts.prompt }] }],
          generationConfig: { temperature: opts.temperature ?? 0, responseMimeType: "application/json" },
        }),
      });
    } catch (e) {
      const timedOut = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      return { ok: false, error: timedOut ? "Gemini request timed out" : "Could not reach the Gemini API" };
    }

    let body: GeminiResponse;
    try {
      body = (await res.json()) as GeminiResponse;
    } catch {
      return { ok: false, error: `Gemini returned HTTP ${res.status} with an unreadable body` };
    }
    if (!res.ok) {
      // Google's error messages describe the problem (bad key, unknown model, quota) without echoing the key.
      return { ok: false, error: `Gemini HTTP ${res.status}: ${(body.error?.message ?? body.error?.status ?? "request failed").slice(0, 200)}` };
    }
    if (body.promptFeedback?.blockReason) return { ok: false, error: `Gemini blocked the prompt (${body.promptFeedback.blockReason})` };

    const candidate = body.candidates?.[0];
    if (!candidate) return { ok: false, error: "Gemini returned no candidates" };
    if (candidate.finishReason && candidate.finishReason !== "STOP") {
      return { ok: false, error: `Gemini stopped early (${candidate.finishReason})` };
    }
    const text = (candidate.content?.parts ?? [])
      .filter((p) => !p.thought && typeof p.text === "string")
      .map((p) => p.text)
      .join("");

    let json: unknown;
    try {
      json = JSON.parse(stripFence(text));
    } catch {
      return { ok: false, error: "Model output was not valid JSON" };
    }
    const parsed = opts.schema.safeParse(json);
    if (!parsed.success) return { ok: false, error: `Model output failed validation: ${parsed.error.issues[0]?.message ?? ""}` };
    return { ok: true, data: parsed.data, model: `gemini:${this.model}` };
  }
}
