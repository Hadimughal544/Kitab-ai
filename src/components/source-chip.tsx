"use client";

import { BookOpenText } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import type { Source } from "@/components/source-viewer";
import { formatSourceLabel } from "@/lib/answer-format";

// Loaded on first click: most answers are read without ever opening a source.
const SourceViewer = dynamic(() => import("@/components/source-viewer").then((m) => m.SourceViewer));

export function SourceChip({ source, onOpen }: { source: Source; onOpen: (source: Source) => void }) {
  const label = formatSourceLabel(source.chapter, source.page);
  return (
    <button
      type="button"
      onClick={() => onOpen(source)}
      aria-label={`Show source ${source.n}: ${label}`}
      className="touch-target inline-flex min-h-9 touch-manipulation items-center gap-1.5 rounded-full border bg-primary-soft px-3 text-sm font-medium text-primary-soft-foreground transition-colors outline-none hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.98]"
    >
      <BookOpenText className="size-3.5" aria-hidden />
      {label}
    </button>
  );
}

/** A row of source chips; clicking one opens the original book text. */
export function SourceChips({ sources }: { sources: Source[] }) {
  const [selected, setSelected] = useState<Source | null>(null);
  if (sources.length === 0) return null;
  return (
    <>
      <ul className="flex flex-wrap gap-2" aria-label="Sources">
        {sources.map((s) => (
          <li key={s.n}>
            <SourceChip source={s} onOpen={setSelected} />
          </li>
        ))}
      </ul>
      {selected && <SourceViewer source={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
