// Single place for env access so model names and RAG tuning never get hard-coded elsewhere.
// Read lazily (each call) so `next build` and tests work without a populated environment.
function num(name: string, fallback: number): number {
  const raw = process.env[name];
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) ? n : fallback;
}

export function getEnv() {
  return {
    geminiApiKey: process.env.GEMINI_API_KEY ?? "",
    geminiChatModel: process.env.GEMINI_CHAT_MODEL || "gemini-3.1-flash-lite",
    // OCR of scanned books reads page images; defaults to the chat model unless overridden.
    geminiOcrModel: process.env.GEMINI_OCR_MODEL || process.env.GEMINI_CHAT_MODEL || "gemini-3.1-flash-lite",
    geminiEmbeddingModel: process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001",
    groqApiKey: process.env.GROQ_API_KEY ?? "",
    groqModel: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
    mistralApiKey: process.env.MISTRAL_API_KEY ?? "",
    mistralModel: process.env.MISTRAL_MODEL || "mistral-small-latest",
    providerOrder: (process.env.AI_PROVIDER_ORDER || "gemini,groq,mistral")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    ragTopK: num("RAG_TOP_K", 6),
    ragMinSimilarity: num("RAG_MIN_SIMILARITY", 0.55),
    dailyQuestionLimit: num("DAILY_QUESTION_LIMIT", 30),
    userDailyQuestionLimit: num("USER_DAILY_QUESTION_LIMIT", 100),
    authSecret: process.env.BETTER_AUTH_SECRET ?? "",
    authUrl: process.env.BETTER_AUTH_URL ?? "",
    googleClientId: process.env.GOOGLE_CLIENT_ID ?? "",
    googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
    ipHashSalt: process.env.IP_HASH_SALT ?? "",
  };
}
