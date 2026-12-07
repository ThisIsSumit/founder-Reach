import { extractText, getDocumentProxy } from "unpdf";

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export type ExtractResult = { ok: true; text: string; pages: number } | { ok: false; error: string };

/** Validates a PDF buffer and extracts its text with line breaks preserved. */
export async function extractPdfText(bytes: Uint8Array): Promise<ExtractResult> {
  if (bytes.byteLength === 0) return { ok: false, error: "The file is empty." };
  if (bytes.byteLength > MAX_RESUME_BYTES) return { ok: false, error: "The PDF must be 5 MB or smaller." };
  if (!(bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46)) {
    return { ok: false, error: "That file does not look like a valid PDF." };
  }
  try {
    const pdf = await getDocumentProxy(bytes.slice());
    const result = await extractText(pdf, { mergePages: true });
    const text = (Array.isArray(result.text) ? result.text.join("\n") : result.text).replace(/\u0000/g, "").trim();
    if (text.length < 50) {
      return { ok: false, error: "Very little text was found. Scanned/image-only PDFs are not supported — please upload a text-based PDF." };
    }
    return { ok: true, text: text.slice(0, 60000), pages: result.totalPages };
  } catch {
    return { ok: false, error: "We could not read text from this PDF. Is it password-protected or corrupted?" };
  }
}
