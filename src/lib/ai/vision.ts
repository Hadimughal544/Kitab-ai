import { getEnv } from "@/lib/env";
import { splitPages } from "@/lib/rag/ocr-clean";
import { ProviderError, isRetryableStatus, timedFetch } from "./errors";

const BASE = "https://generativelanguage.googleapis.com/v1beta";

const PROMPT = [
  "Transcribe all the text on this textbook page exactly as printed, in reading order.",
  "Keep headings (for example 'Chapter 3' or 'Unit 2' and their titles) and keep paragraph breaks.",
  "Write formulas in plain text, for example: v = u + at. Write tables as rows with ' | ' between cells.",
  "Include figure captions and numbered questions. Leave out the page number and any running header or footer.",
  "Do not describe pictures, translate, summarise or add comments. If the page has no text, reply with nothing.",
].join("\n");

export type Transcription = { text: string; blockedReason: string | null };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
};

type Part = { text: string } | { inline_data: { mime_type: string; data: string } };

const imagePart = (image: Uint8Array, mimeType: string): Part => ({ inline_data: { mime_type: mimeType, data: Buffer.from(image).toString("base64") } });

/** One Gemini call. Retries rate limits (free tier) with backoff; a refused page comes back as `blockedReason`. */
async function generate(parts: Part[], maxOutputTokens: number, maxRetries = 6): Promise<Transcription> {
  const env = getEnv();
  if (!env.geminiApiKey) throw new ProviderError("GEMINI_API_KEY is not set", false);
  const body = JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { temperature: 0, maxOutputTokens } });

  for (let attempt = 0; ; attempt++) {
    try {
      const res = await timedFetch(
        `${BASE}/models/${env.geminiOcrModel}:generateContent`,
        { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": env.geminiApiKey }, body },
        120_000,
      );
      if (!res.ok) {
        throw new ProviderError(`OCR HTTP ${res.status}: ${(await res.text()).slice(0, 250)}`, isRetryableStatus(res.status), res.status);
      }
      const json = (await res.json()) as GeminiResponse;
      const candidate = json.candidates?.[0];
      const text = (candidate?.content?.parts ?? [])
        .filter((p) => !p.thought && p.text)
        .map((p) => p.text)
        .join("");
      const reason = json.promptFeedback?.blockReason ?? (["SAFETY", "RECITATION", "PROHIBITED_CONTENT"].includes(candidate?.finishReason ?? "") ? candidate?.finishReason : null);
      return { text, blockedReason: text ? null : (reason ?? null) };
    } catch (err) {
      if (!(err instanceof ProviderError) || !err.retryable || attempt >= maxRetries) throw err;
      const wait = Math.min(65_000, 6_000 * 2 ** attempt);
      console.warn(`  OCR rate-limited or failed (${err.message.slice(0, 70)}). Waiting ${Math.round(wait / 1000)}s...`);
      await sleep(wait);
    }
  }
}

/** Reads one page image. */
export function transcribePage(image: Uint8Array, mimeType = "image/jpeg"): Promise<Transcription> {
  return generate([imagePart(image, mimeType), { text: PROMPT }], 4096);
}

/**
 * Reads several consecutive pages in ONE request (far fewer calls on the free tier). Returns null when the
 * reply can't be split back into exactly one text per page; the caller then falls back to single pages.
 */
export async function transcribePages(images: Uint8Array[], mimeType = "image/jpeg"): Promise<string[] | null> {
  const instructions = `${PROMPT}\nYou are given ${images.length} page images, in order. For each page, output a line exactly like "=== PAGE 1 ===" (then 2, 3, ...) followed by that page's text.`;
  const result = await generate([...images.map((img) => imagePart(img, mimeType)), { text: instructions }], 4096 * images.length);
  return result.text ? splitPages(result.text, images.length) : null;
}
