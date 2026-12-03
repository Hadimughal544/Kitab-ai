"use client";

import { SendHorizontal, SlidersHorizontal } from "lucide-react";
import { useImperativeHandle, useLayoutEffect, useRef, type FormEvent, type KeyboardEvent, type Ref } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { textAttrs } from "@/components/script-lang";

const MAX_LENGTH = 500;
const MIN_LENGTH = 3;
const MAX_HEIGHT_PX = 168; // about 6 lines

type Props = {
  value: string;
  onChange: (value: string) => void;
  /** Resolves true when the question was answered, so the text can be cleared. */
  onSend: (question: string) => Promise<boolean>;
  /** True while waiting for an answer, or when the daily limit is reached. */
  disabled: boolean;
  placeholder?: string;
  textareaRef?: Ref<HTMLTextAreaElement>;
  /** Opens the settings sheet (phones only). */
  onOpenSettings?: () => void;
};

export function ChatInput({ value, onChange, onSend, disabled, placeholder = "Type your question…", textareaRef, onOpenSettings }: Props) {
  const canSend = !disabled && value.trim().length >= MIN_LENGTH;
  const innerRef = useRef<HTMLTextAreaElement>(null);
  // Lets the parent focus the box (example-question chips) while this component keeps its own ref for sizing.
  useImperativeHandle(textareaRef, () => innerRef.current as HTMLTextAreaElement);

  // Grow with the text up to ~6 lines, then scroll. Done in JS so it works in every browser.
  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT_PX)}px`;
    // Only show a scrollbar once the text is taller than the box can grow.
    el.style.overflowY = el.scrollHeight > MAX_HEIGHT_PX ? "auto" : "hidden";
  }, [value]);

  async function send() {
    if (!canSend) return;
    // Keep the text if the request fails so the student can retry without retyping.
    if (await onSend(value.trim())) onChange("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    // isComposing: don't send while an Urdu/IME keyboard is still choosing a word.
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send();
    }
  }

  const remainingChars = MAX_LENGTH - value.length;

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void send();
      }}
      className="flex items-end gap-2"
    >
      {onOpenSettings && (
        <Button type="button" variant="outline" size="icon" onClick={onOpenSettings} aria-label="Answer settings" className="size-11 shrink-0 lg:hidden">
          <SlidersHorizontal className="size-5" aria-hidden />
        </Button>
      )}
      <div className="relative flex-1">
        <Label htmlFor="question" className="sr-only">
          Your question
        </Label>
        <Textarea
          id="question"
          ref={innerRef}
          {...textAttrs(value)}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          maxLength={MAX_LENGTH}
          rows={1}
          placeholder={placeholder}
          aria-describedby="question-hint"
          className="field-sizing-fixed max-h-42 min-h-11 resize-none rounded-2xl bg-card px-4 py-2.5 text-base leading-6"
        />
        <p id="question-hint" className="sr-only">
          Press Enter to send, Shift and Enter for a new line. Up to {MAX_LENGTH} characters.
        </p>
        {remainingChars <= 80 && (
          <span className="pointer-events-none absolute end-3 -top-5 text-xs text-muted-foreground tabular-nums" aria-live="polite">
            {remainingChars} left
          </span>
        )}
      </div>
      <Button type="submit" size="icon" disabled={!canSend} aria-label="Send question" className="size-11 shrink-0 rounded-full">
        <SendHorizontal className="size-5" aria-hidden />
      </Button>
    </form>
  );
}
