"use client";

import { ChevronDown, Trash2 } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { AnswerBadge } from "@/components/answer-badge";
import { AnswerText } from "@/components/answer-text";
import { SaveButton } from "@/components/save-button";
import { SourceChips } from "@/components/source-chip";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { formatDate } from "@/lib/format";
import { deleteHistoryItem } from "@/lib/user/actions";
import type { HistoryRow } from "@/lib/user/queries";

export function HistoryItem({ item, showBook = true }: { item: HistoryRow; showBook?: boolean }) {
  const [pending, start] = useTransition();

  function onDelete() {
    start(async () => {
      const result = await deleteHistoryItem({ historyId: item.id });
      if (!result.ok) toast.error(result.error);
    });
  }

  return (
    <Collapsible className="border-b last:border-b-0">
      <CollapsibleTrigger className="group flex w-full items-start justify-between gap-3 py-3 text-left focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
        <span className="min-w-0">
          <span dir="auto" className="block truncate font-medium">
            {item.question}
          </span>
          <span className="block text-sm text-muted-foreground">
            {showBook && `${item.bookTitle} · `}
            {formatDate(item.createdAt)}
          </span>
        </span>
        <ChevronDown className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" aria-hidden />
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-3 border-s-2 border-primary/40 ps-4 pb-4">
        <AnswerBadge outcome={item.outcome} />
        <AnswerText text={item.answer} />
        <SourceChips sources={item.sources} />
        <div className="flex items-center gap-1">
          <SaveButton historyId={item.id} initialSaved={item.savedAt !== null} />
          <Button variant="ghost" size="sm" onClick={onDelete} disabled={pending} className="gap-1.5 text-muted-foreground">
            <Trash2 aria-hidden /> Delete
          </Button>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
