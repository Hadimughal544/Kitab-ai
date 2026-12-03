"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Board } from "@/db/schema";
import { requestBook } from "@/lib/api-client";
import { MEDIUM_LABELS } from "@/lib/labels";
import { bookRequestSchema } from "@/lib/schemas";

type Props = { board: Board; classLevel: number };

export function RequestBookForm({ board, classLevel }: Props) {
  const [subject, setSubject] = useState("");
  const [medium, setMedium] = useState<keyof typeof MEDIUM_LABELS>("english");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = bookRequestSchema.safeParse({ board, classLevel, subject, medium });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError(null);
    setStatus("sending");
    const result = await requestBook(parsed.data);
    if (result.ok) {
      setStatus("sent");
      toast.success("Request noted. Thank you!");
    } else {
      setStatus("idle");
      setError(result.error);
    }
  }

  if (status === "sent") {
    return <p className="text-sm text-muted-foreground">Thanks. We&apos;ve noted that you&apos;d like this book.</p>;
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="request-subject">Subject</Label>
        <Input
          id="request-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="e.g. Chemistry"
          aria-invalid={!!error}
          aria-describedby={error ? "request-error" : undefined}
          className="h-10"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="request-medium">Medium</Label>
        <Select value={medium} onValueChange={(v) => setMedium(v as typeof medium)}>
          <SelectTrigger id="request-medium" className="h-10 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(MEDIUM_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {error && (
        <p id="request-error" role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={status === "sending"} className="h-10">
        {status === "sending" ? "Sending…" : "Request this book"}
      </Button>
    </form>
  );
}
