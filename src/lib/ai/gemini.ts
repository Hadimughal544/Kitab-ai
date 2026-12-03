import { EMBEDDING_DIMENSIONS } from "@/db/schema";
import { getEnv } from "@/lib/env";
import { ProviderError, isRetryableStatus, timedFetch } from "./errors";
import type { ChatRequest, ChatResult } from "./types";

const BASE = "https://generativelanguage.googleapis.com/v1beta";

export type EmbedTaskType = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Embeds many texts in one call. Documents and queries use different task types
 * because Gemini optimises the vectors differently for each side of the search.
 * Retries 429/5xx with exponential backoff (free tier rate limits are tight).
 */
export async function embedTexts(
  texts: string[],
  taskType: EmbedTaskType,
  { maxRetries = 5 }: { maxRetries?: number } = {},
): Promise<number[][]> {
  const env = getEnv();
  if (!env.geminiApiKey) throw new ProviderError("GEMINI_API_KEY is not set", false);
  const model = `models/${env.geminiEmbeddingModel}`;
  const body = JSON.stringify({
    requests: texts.map((text) => ({
      model,
      content: { parts: [{ text }] },
      taskType,
      outputDimensionality: EMBEDDING_DIMENSIONS,
    })),
  });

  for (let attempt = 0; ; attempt++) {
    try {
      const res = await timedFetch(
        `${BASE}/${model}:batchEmbedContents`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": env.geminiApiKey },
          body,
        },
        60_000,
      );
      if (!res.ok) {
        const detail = (await res.text()).slice(0, 300);
        throw new ProviderError(`embedding HTTP ${res.status}: ${detail}`, isRetryableStatus(res.status), res.status);
      }
      const json = (await res.json()) as { embeddings?: { values: number[] }[] };
      if (!json.embeddings || json.embeddings.length !== texts.length) {
        throw new ProviderError("embedding response had the wrong number of vectors", false);
      }
      return json.embeddings.map((e) => e.values);
    } catch (err) {
      if (!(err instanceof ProviderError) || !err.retryable || attempt >= maxRetries) throw err;
      const wait = Math.min(60_000, 2_000 * 2 ** attempt);
      console.warn(`  embedding failed (${err.message.slice(0, 80)}). Retrying in ${wait / 1000}s...`);
      await sleep(wait);
    }
  }
}

export async function embedQuery(text: string): Promise<number[]> {
  return (await embedTexts([text], "RETRIEVAL_QUERY"))[0];
}

/** pgvector accepts vectors as the text literal '[0.1,0.2,...]'. */
export function toVectorLiteral(v: number[]): string {
  return `[${v.join(",")}]`;
}

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
};

export async function geminiChat(req: ChatRequest): Promise<ChatResult> {
  const env = getEnv();
  const model = env.geminiChatModel;
  const res = await timedFetch(`${BASE}/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": env.geminiApiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: req.system }] },
      contents: [{ role: "user", parts: [{ text: req.prompt }] }],
      generationConfig: { temperature: req.temperature, maxOutputTokens: req.maxTokens },
    }),
  });
  if (!res.ok) {
    throw new ProviderError(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`, isRetryableStatus(res.status), res.status);
  }
  const json = (await res.json()) as GeminiResponse;
  // Reasoning models may return "thought" parts; they are not part of the answer.
  const text = (json.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => !p.thought && p.text)
    .map((p) => p.text)
    .join("")
    .trim();
  if (!text) throw new ProviderError("empty response", true);
  return { text, provider: `gemini:${model}` };
}
