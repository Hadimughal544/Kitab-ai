import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chatWithFallback } from "@/lib/ai/gateway";
import { AllProvidersFailedError } from "@/lib/ai/errors";

const req = { system: "s", prompt: "p", maxTokens: 100, temperature: 0.2 };
const geminiOk = (text: string) =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "hidden", thought: true }, { text }] } }] }));
const openAiOk = (text: string) => new Response(JSON.stringify({ choices: [{ message: { content: text } }] }));

function setEnv(env: Record<string, string>) {
  for (const k of ["GEMINI_API_KEY", "GROQ_API_KEY", "MISTRAL_API_KEY", "AI_PROVIDER_ORDER"]) delete process.env[k];
  Object.assign(process.env, env);
}

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe("chatWithFallback", () => {
  it("uses gemini first and drops thought parts", async () => {
    setEnv({ GEMINI_API_KEY: "g", GROQ_API_KEY: "q" });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(geminiOk("hello")));
    const r = await chatWithFallback(req);
    expect(r.text).toBe("hello");
    expect(r.provider).toMatch(/^gemini:/);
  });

  it("falls through to the next provider on 429", async () => {
    setEnv({ GEMINI_API_KEY: "g", GROQ_API_KEY: "q" });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response("slow down", { status: 429 })).mockResolvedValueOnce(openAiOk("from groq")));
    const r = await chatWithFallback(req);
    expect(r.text).toBe("from groq");
    expect(r.provider).toMatch(/^groq:/);
  });

  it("skips providers without a key and honours the order", async () => {
    setEnv({ GROQ_API_KEY: "q", MISTRAL_API_KEY: "m", AI_PROVIDER_ORDER: "mistral,groq,gemini" });
    const fetchMock = vi.fn().mockResolvedValue(openAiOk("x"));
    vi.stubGlobal("fetch", fetchMock);
    const r = await chatWithFallback(req);
    expect(r.provider).toMatch(/^mistral:/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("throws a combined error when every provider fails", async () => {
    setEnv({ GEMINI_API_KEY: "g", GROQ_API_KEY: "q" });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("boom", { status: 503 })));
    const err = await chatWithFallback(req).catch((e) => e);
    expect(err).toBeInstanceOf(AllProvidersFailedError);
    expect(err.message).toContain("gemini");
    expect(err.message).toContain("groq");
  });

  it("throws a clear error when no key is configured", async () => {
    setEnv({});
    await expect(chatWithFallback(req)).rejects.toThrow(/No AI provider is configured/);
  });
});
