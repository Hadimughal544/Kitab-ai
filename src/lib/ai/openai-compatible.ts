import { ProviderError, isRetryableStatus, timedFetch } from "./errors";
import type { ChatRequest, ChatResult } from "./types";

type Endpoint = { name: string; baseUrl: string; apiKey: string; model: string };

export const GROQ_URL = "https://api.groq.com/openai/v1";
export const MISTRAL_URL = "https://api.mistral.ai/v1";

/** Groq and Mistral both speak the OpenAI chat-completions format. */
export async function openAiCompatibleChat(ep: Endpoint, req: ChatRequest): Promise<ChatResult> {
  const res = await timedFetch(`${ep.baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${ep.apiKey}` },
    body: JSON.stringify({
      model: ep.model,
      messages: [
        { role: "system", content: req.system },
        { role: "user", content: req.prompt },
      ],
      temperature: req.temperature,
      max_tokens: req.maxTokens,
    }),
  });
  if (!res.ok) {
    throw new ProviderError(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`, isRetryableStatus(res.status), res.status);
  }
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = json.choices?.[0]?.message?.content?.trim();
  if (!text) throw new ProviderError("empty response", true);
  return { text, provider: `${ep.name}:${ep.model}` };
}
