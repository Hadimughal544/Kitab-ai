"use client";

import { BookMarked, BookSearch, RefreshCw, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BookCard } from "@/components/book-card";
import { EmptyState } from "@/components/empty-state";
import { RequestBookDialog } from "@/components/request-book-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { Board } from "@/db/schema";
import { BOARD_OPTIONS, CLASS_OPTIONS } from "@/lib/labels";
import type { CatalogBook } from "@/lib/schemas";

type Props = {
  books: CatalogBook[];
  onSelect: (book: CatalogBook) => void;
  /** Pre-filled from a signed-in student's profile. */
  initialBoard?: Board | null;
  initialClass?: number | null;
  /** True when the catalog couldn't be loaded; shows a retry instead of an empty list. */
  loadError?: boolean;
};

export function BookPickerSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading books">
      <Skeleton className="h-28 w-full rounded-2xl sm:h-24" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-44 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export function BookPicker({ books, onSelect, initialBoard = null, initialClass = null, loadError = false }: Props) {
  const router = useRouter();
  const [board, setBoard] = useState<Board | null>(initialBoard);
  const [classLevel, setClassLevel] = useState<number | null>(initialClass);

  const matches = useMemo(
    () => (board && classLevel ? books.filter((b) => b.board === board && b.classLevel === classLevel) : []),
    [books, board, classLevel],
  );

  if (loadError) {
    return (
      <EmptyState icon={TriangleAlert} tone="danger" title="We couldn't load the books" description="Something went wrong on our side. Please try again in a moment.">
        <Button size="lg" className="gap-2" onClick={() => router.refresh()}>
          <RefreshCw aria-hidden />
          Try again
        </Button>
      </EmptyState>
    );
  }

  return (
    <section aria-labelledby="pick-heading" className="space-y-6">
      <div className="rounded-2xl border bg-card p-4 shadow-soft sm:p-5">
        <h2 id="pick-heading" className="mb-4 text-lg font-semibold tracking-tight">
          Which book are you studying?
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="board">Board</Label>
            <Select value={board ?? ""} onValueChange={(v) => setBoard(v as Board)}>
              <SelectTrigger id="board" className="h-11 w-full">
                <SelectValue placeholder="Choose your board" />
              </SelectTrigger>
              <SelectContent>
                {BOARD_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="class">Class</Label>
            <Select value={classLevel ? String(classLevel) : ""} onValueChange={(v) => setClassLevel(Number(v))}>
              <SelectTrigger id="class" className="h-11 w-full">
                <SelectValue placeholder="Choose your class" />
              </SelectTrigger>
              <SelectContent>
                {CLASS_OPTIONS.map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    Class {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div aria-live="polite">
        {!board || !classLevel ? (
          <p className="flex items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-8 text-sm text-muted-foreground">
            <BookSearch className="size-4 shrink-0" aria-hidden />
            Choose your board and class to see your books.
          </p>
        ) : matches.length > 0 ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {matches.map((book) => (
              <li key={book.id} className="motion-safe:animate-fade-in">
                <BookCard book={book} onSelect={onSelect} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={BookMarked} title="Book not available yet" description="We don't have a book for this board and class yet. Request it and we'll add the most requested ones first.">
            <RequestBookDialog board={board} classLevel={classLevel} />
          </EmptyState>
        )}
      </div>
    </section>
  );
}
