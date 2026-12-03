import { getEnv } from "@/lib/env";

export const SITE = {
  name: "Kitab AI",
  title: "Kitab AI: answers from your own textbook",
  tagline: "Answers from your own textbook, with the page to prove it.",
  description:
    "Ask a question and get an answer from your own Pakistani board textbook, with the exact chapter and page, in board-exam format. Honest when it's not in the book.",
  // Brand colours for places that can't read CSS variables (manifest, OG image, theme-color).
  colors: { teal: "#1b6a63", tealLight: "#6cc4b8", paper: "#f6f2e9", ink: "#1d2330", night: "#1a1d23" },
} as const;

export const siteUrl = () => getEnv().siteUrl;
