"use client";

import { ArrowLeft, CircleAlert, MessageCircleQuestion } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AnswerControls } from "@/components/answer-controls";
import { SubjectIcon } from "@/components/book-card";
import { ChatInput } from "@/components/chat-input";
import { ChatMessage } from "@/components/chat-message";
import { QuotaCounter } from "@/components/quota-counter";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAsk } from "@/hooks/use-ask";
import { usePreferences, type Preferences } from "@/hooks/use-preferences";
import { MEDIUM_LABELS } from "@/lib/labels";
import type { CatalogBook } from "@/lib/schemas";

// `savedPreferences` is set for signed-in students (their profile); null means guest.
type Props = { book: CatalogBook; onBack: () => void; savedPreferences: Preferences | null };

const examplesFor = (subject: string) => [
  `What are the key definitions in ${subject}?`,
  "Summarise the first chapter in simple words",
  "Explain the most important rule with an example",
  "Give me a short exam answer on a topic from this book",
];

function BookInfo({ book, onBack }: { book: CatalogBook; onBack: () => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-soft-foreground">
          <SubjectIcon subject={book.subject} className="size-6" />
        </span>
        <div className="min-w-0">
          <h1 className="text-lg leading-snug font-semibold tracking-tight">{book.title}</h1>
          <p className="text-sm text-muted-foreground">
            {book.subject} · Class {book.classLevel}
          </p>
          <Badge variant="secondary" className="mt-2">
            {MEDIUM_LABELS[book.medium]}
          </Badge>
        </div>
      </div>
      <Button variant="outline" onClick={onBack} className="w-full gap-2">
        <ArrowLeft aria-hidden />
        Change book
      </Button>
    </div>
  );
}

export function ChatWindow({ book, onBack, savedPreferences }: Props) {
  const [preferences, updatePreferences] = usePreferences(savedPreferences);
  const { messages, loading, error, remaining, ask } = useAsk(book.id);
  const [draft, setDraft] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const limitReached = remaining === 0;

  // Errors (including the daily limit) show as a toast and stay visible inline.
  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  // Keep the newest message in view, without animating for people who asked for less motion.
  useEffect(() => {
    if (messages.length === 0) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    endRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
  }, [messages]);

  function fillExample(text: string) {
    setDraft(text);
    inputRef.current?.focus();
  }

  return (
    <section aria-label={`Chat about ${book.title}`} className="flex flex-1 flex-col py-4 lg:grid lg:grid-cols-[19rem_minmax(0,1fr)] lg:gap-8 lg:py-8">
      {/* Desktop sidebar */}
      <aside aria-label="Book and answer settings" className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
        <div className="space-y-6 rounded-2xl border bg-card p-5 shadow-soft">
          <BookInfo book={book} onBack={onBack} />
          <hr />
          <AnswerControls value={preferences} onChange={updatePreferences} />
          <hr />
          <QuotaCounter remaining={remaining} />
        </div>
      </aside>

      {/* Phone book bar (the sidebar's content moves here and into the settings sheet) */}
      <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border bg-card p-3 shadow-soft lg:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-soft-foreground">
            <SubjectIcon subject={book.subject} className="size-5" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-base leading-tight font-semibold">{book.title}</h1>
            <p className="truncate text-xs text-muted-foreground">
              {book.subject} · Class {book.classLevel}
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={onBack} className="shrink-0 gap-1.5">
          <ArrowLeft aria-hidden />
          Change
        </Button>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex-1 space-y-8 pb-6" aria-live="polite">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center px-2 py-10 text-center motion-safe:animate-fade-in">
              <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary-soft-foreground">
                <MessageCircleQuestion className="size-7" aria-hidden />
              </span>
              <h2 className="text-xl font-semibold tracking-tight">What would you like to know?</h2>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Ask anything from <span className="font-medium text-foreground">{book.title}</span>, or start with one of these.
              </p>
              <ul className="mt-6 flex max-w-xl flex-wrap justify-center gap-2">
                {examplesFor(book.subject).map((q) => (
                  <li key={q}>
                    <button
                      type="button"
                      onClick={() => fillExample(q)}
                      className="touch-target rounded-full border bg-card px-4 py-2 text-sm shadow-soft transition-colors outline-none hover:border-primary/50 hover:bg-primary-soft focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.98]"
                    >
                      {q}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            messages.map((m) => <ChatMessage key={m.id} message={m} />)
          )}
          <div ref={endRef} />
        </div>

        <div className="sticky bottom-0 -mx-4 space-y-3 border-t bg-background/90 px-4 pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:mx-0 lg:rounded-2xl lg:border lg:bg-card lg:px-4 lg:shadow-soft">
          {error && (
            <Alert variant="destructive" role="alert">
              <CircleAlert aria-hidden />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {limitReached && !error && (
            <Alert role="status">
              <CircleAlert aria-hidden />
              <AlertDescription>You&apos;ve used all of today&apos;s questions. Come back tomorrow, or sign in for a higher limit.</AlertDescription>
            </Alert>
          )}
          <ChatInput
            value={draft}
            onChange={setDraft}
            onSend={(question) => ask(question, preferences)}
            disabled={loading || limitReached}
            textareaRef={inputRef}
            onOpenSettings={() => setSettingsOpen(true)}
          />
          <QuotaCounter remaining={remaining} className="lg:hidden" />
        </div>
      </div>

      {/* Phone settings sheet */}
      <Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
        <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-2xl">
          <SheetHeader>
            <SheetTitle>Answer settings</SheetTitle>
            <SheetDescription>Choose how the answer is written. Your choices are remembered.</SheetDescription>
          </SheetHeader>
          <div className="space-y-5 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <AnswerControls value={preferences} onChange={updatePreferences} />
            <QuotaCounter remaining={remaining} />
          </div>
        </SheetContent>
      </Sheet>
    </section>
  );
}
