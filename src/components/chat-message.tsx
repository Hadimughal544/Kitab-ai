"use client";

import { Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { AnswerBadge } from "@/components/answer-badge";
import { AnswerText } from "@/components/answer-text";
import { CopyButton } from "@/components/copy-button";
import { SaveButton } from "@/components/save-button";
import { textAttrs } from "@/components/script-lang";
import { SourceChips } from "@/components/source-chip";
import { Skeleton } from "@/components/ui/skeleton";
import type { Message } from "@/hooks/use-ask";

/** There is no streaming, so these two stages are a timed hint that work is happening, not real progress. */
function PendingAnswer() {
  const [stage, setStage] = useState<"searching" | "writing">("searching");
  useEffect(() => {
    const t = setTimeout(() => setStage("writing"), 2500);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="space-y-3" role="status">
      <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        {stage === "searching" ? "Searching your book" : "Writing answer"}
        <span aria-hidden className="inline-flex gap-1">
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-1.5 rounded-full bg-primary motion-safe:animate-dots" style={{ animationDelay: `${i * 0.2}s` }} />
          ))}
        </span>
        <span className="sr-only">…</span>
      </p>
      <div className="space-y-2" aria-hidden>
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}

export function ChatMessage({ message }: { message: Message }) {
  const { question, response } = message;
  return (
    <article className="space-y-4 motion-safe:animate-message-in">
      <div className="flex justify-end">
        <p {...textAttrs(question)} className="max-w-[88%] rounded-2xl rounded-ee-md bg-primary px-4 py-2.5 text-base leading-7 text-primary-foreground shadow-soft sm:max-w-[75%]">
          {question}
        </p>
      </div>

      <div className="max-w-full rounded-2xl rounded-es-md border bg-card p-4 shadow-soft sm:p-5">
        {response ? (
          <div className="space-y-4">
            <AnswerBadge outcome={response.outcome} />
            <AnswerText text={response.answer} />
            <SourceChips sources={response.sources} />
            <div className="-mx-2 flex flex-wrap items-center gap-1 border-t pt-2">
              <CopyButton text={response.answer} />
              {response.historyId !== null && <SaveButton historyId={response.historyId} />}
              {response.cached && (
                <span className="ms-auto inline-flex items-center gap-1 px-2 text-xs text-muted-foreground" title="This exact question was answered before, so the reply was instant.">
                  <Zap className="size-3.5" aria-hidden />
                  Instant (cached)
                </span>
              )}
            </div>
          </div>
        ) : (
          <PendingAnswer />
        )}
      </div>
    </article>
  );
}
