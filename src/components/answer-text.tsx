"use client";

import { lazy, Suspense } from "react";
import { textAttrs } from "@/components/script-lang";

// Loaded on demand: the Markdown + KaTeX code is only downloaded once an answer is actually shown.
const AnswerMarkdown = lazy(() => import("@/components/answer-markdown"));

/** The one place answers are displayed (chat and account history), so they always look the same. */
export function AnswerText({ text }: { text: string }) {
  return (
    <Suspense
      // Same text in a similar box while the renderer loads, so the layout doesn't jump.
      fallback={
        <p {...textAttrs(text)} className="text-base leading-7 whitespace-pre-wrap sm:text-[1.0625rem] sm:leading-8">
          {text}
        </p>
      }
    >
      <AnswerMarkdown text={text} />
    </Suspense>
  );
}
