import { BOARDS, type Board } from "@/db/schema";
import type { AnswerMode, Language } from "@/lib/rag/prompt";

// All user-facing wording lives here so it can be changed in one place.
export const BOARD_OPTIONS = (Object.entries(BOARDS) as [Board, string][]).map(([value, label]) => ({ value, label }));
export const CLASS_OPTIONS = Array.from({ length: 12 }, (_, i) => i + 1);

export const MODE_OPTIONS: { value: AnswerMode; label: string; hint: string }[] = [
  { value: "short", label: "Short", hint: "2 marks" },
  { value: "long", label: "Long", hint: "5 marks" },
  { value: "simple", label: "Explain simply", hint: "Plain words" },
];

export const LANGUAGE_OPTIONS: { value: Language; label: string }[] = [
  { value: "english", label: "English" },
  { value: "urdu", label: "اردو" },
  { value: "roman-urdu", label: "Roman Urdu" },
];

export const MEDIUM_LABELS = { english: "English medium", urdu: "Urdu medium" } as const;

export const DISCLAIMER = "AI can make mistakes. Check important answers with your teacher or textbook.";
