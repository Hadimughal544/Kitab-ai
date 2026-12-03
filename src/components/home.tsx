"use client";

import { useState, type ReactNode } from "react";
import { BookPicker } from "@/components/book-picker";
import { ChatWindow } from "@/components/chat-window";
import type { Profile } from "@/lib/user/queries";
import type { CatalogBook } from "@/lib/schemas";

type Props = {
  books: CatalogBook[];
  profile: Profile | null;
  initialBookId: number | null;
  /** Server-rendered intro shown above the picker (not while chatting). */
  hero?: ReactNode;
  /** Server-rendered explainer shown below the picker. */
  intro?: ReactNode;
  catalogError?: boolean;
};

/** Two steps: pick a book, then chat. The Chat is keyed by book so switching books starts clean. */
export function Home({ books, profile, initialBookId, hero, intro, catalogError = false }: Props) {
  const [book, setBook] = useState<CatalogBook | null>(() => books.find((b) => b.id === initialBookId) ?? null);
  if (book) return <ChatWindow key={book.id} book={book} onBack={() => setBook(null)} savedPreferences={profile} />;
  return (
    <>
      {hero}
      <div className="mx-auto w-full max-w-5xl">
        <BookPicker books={books} onSelect={setBook} initialBoard={profile?.board ?? null} initialClass={profile?.classLevel ?? null} loadError={catalogError} />
        {intro}
      </div>
    </>
  );
}
