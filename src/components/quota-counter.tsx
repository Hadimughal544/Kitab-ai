import { Gauge } from "lucide-react";
import { cn } from "@/lib/utils";

export function QuotaCounter({ remaining, className }: { remaining: number | null; className?: string }) {
  if (remaining === null) return null;
  const tone = remaining === 0 ? "text-destructive" : remaining <= 3 ? "text-warning" : "text-muted-foreground";
  return (
    <p className={cn("flex items-center gap-2 text-sm", tone, className)} aria-live="polite">
      <Gauge className="size-4 shrink-0" aria-hidden />
      {remaining === 1 ? "1 question left today" : `${remaining} questions left today`}
    </p>
  );
}
