import { getEnv } from "@/lib/env";
import { AllProvidersFailedError } from "./errors";
import { geminiChat } from "./gemini";
import { GROQ_URL, MISTRAL_URL, openAiCompatibleChat } from "./openai-compatible";
import type { ChatRequest, ChatResult } from "./types";

type Provider = { name: string; available: boolean; call: (req: ChatRequest) => Promise<ChatResult> };

function providers(): Provider[] {
  const env = getEnv();
  return [
    { name: "gemini", available: !!env.geminiApiKey, call: geminiChat },
    {
      name: "groq",
      available: !!env.groqApiKey,
      call: (req) => openAiCompatibleChat({ name: "groq", baseUrl: GROQ_URL, apiKey: env.groqApiKey, model: env.groqModel }, req),
    },
    {
      name: "mistral",
      available: !!env.mistralApiKey,
      call: (req) => openAiCompatibleChat({ name: "mistral", baseUrl: MISTRAL_URL, apiKey: env.mistralApiKey, model: env.mistralModel }, req),
    },
  ];
}

/** Tries providers in AI_PROVIDER_ORDER; moves on only for errors another provider could fix. */
export async function chatWithFallback(req: ChatRequest): Promise<ChatResult> {
  const byName = new Map(providers().map((p) => [p.name, p]));
  const failures: { provider: string; message: string }[] = [];

  for (const name of getEnv().providerOrder) {
    const provider = byName.get(name);
    if (!provider?.available) continue;
    try {
      return await provider.call(req);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      failures.push({ provider: name, message });
      console.warn(`[ai] ${name} failed: ${message}`);
      // Keep going on any error: a wrong model name (404) or bad key is provider-specific,
      // and the final error lists every failure so the cause is still visible.
    }
  }
  throw new AllProvidersFailedError(failures);
}
