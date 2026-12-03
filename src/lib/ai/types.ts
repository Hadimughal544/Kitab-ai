export type ChatRequest = {
  system: string;
  prompt: string;
  maxTokens: number;
  temperature: number;
};

export type ChatResult = {
  text: string;
  /** e.g. "gemini:gemini-3.1-flash-lite" */
  provider: string;
};
