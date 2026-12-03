"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { toggleSaved } from "@/lib/user/actions";

type Props = { historyId: number; initialSaved?: boolean };

export function SaveButton({ historyId, initialSaved = false }: Props) {
  const [saved, setSaved] = useState(initialSaved);
  const [pending, start] = useTransition();

  function onClick() {
    const next = !saved;
    setSaved(next); // optimistic; rolled back if the server refuses
    start(async () => {
      const result = await toggleSaved({ historyId, saved: next });
      if (!result.ok) {
        setSaved(!next);
        toast.error(result.error);
      }
    });
  }

  return (
    <Button variant="ghost" size="sm" onClick={onClick} disabled={pending} aria-pressed={saved} className="gap-1.5 text-muted-foreground hover:text-foreground aria-pressed:text-primary">
      {saved ? <BookmarkCheck aria-hidden /> : <Bookmark aria-hidden />}
      {saved ? "Saved" : "Save"}
    </Button>
  );
}
