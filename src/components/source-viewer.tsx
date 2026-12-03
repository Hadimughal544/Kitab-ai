"use client";

import { textAttrs } from "@/components/script-lang";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { formatSourceLabel } from "@/lib/answer-format";
import type { AskResponse } from "@/lib/schemas";

export type Source = AskResponse["sources"][number];

type Props = { source: Source | null; onClose: () => void };

/** The original book text for a citation: a bottom sheet on phones, a dialog on larger screens. */
export function SourceViewer({ source, onClose }: Props) {
  const isMobile = useIsMobile();
  const onOpenChange = (open: boolean) => !open && onClose();
  const label = source ? formatSourceLabel(source.chapter, source.page) : "";
  const body = source && (
    <blockquote {...textAttrs(source.snippet)} className="max-h-[50dvh] overflow-y-auto rounded-xl border-s-4 border-primary/40 bg-muted/60 p-4 text-base leading-7 whitespace-pre-wrap">
      {source.snippet}
    </blockquote>
  );

  if (isMobile) {
    return (
      <Sheet open={!!source} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="max-h-[85dvh] rounded-t-2xl">
          <SheetHeader>
            <SheetTitle>{label}</SheetTitle>
            <SheetDescription>{source?.chapter ?? "From your textbook"}</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{body}</div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={!!source} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>{source?.chapter ?? "From your textbook"}</DialogDescription>
        </DialogHeader>
        {body}
      </DialogContent>
    </Dialog>
  );
}
