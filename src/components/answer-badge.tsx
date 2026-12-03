import { CircleCheck, CircleX, TriangleAlert, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { AskResponse } from "@/lib/schemas";
import { cn } from "@/lib/utils";

type Outcome = AskResponse["outcome"];

// Colour is always paired with an icon and words, so meaning never depends on colour alone.
const BADGES: Record<Outcome, { label: string; Icon: LucideIcon; className: string }> = {
  in_book: { label: "From your book", Icon: CircleCheck, className: "border-success/30 bg-success-soft text-success" },
  general: { label: "General answer – not from your textbook", Icon: TriangleAlert, className: "border-warning/30 bg-warning-soft text-warning" },
  not_found: { label: "Not found in your book", Icon: CircleX, className: "border-destructive/30 bg-destructive-soft text-destructive" },
};

export function AnswerBadge({ outcome }: { outcome: Outcome }) {
  const { label, Icon, className } = BADGES[outcome];
  return (
    <Badge variant="outline" className={cn("h-auto gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-normal sm:text-sm", className)}>
      <Icon className="size-4 shrink-0" aria-hidden />
      {label}
    </Badge>
  );
}
