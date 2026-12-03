import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = { icon: LucideIcon; title: string; description?: string; children?: ReactNode; className?: string; tone?: "neutral" | "danger" };

/** A friendly "nothing here" block: an icon, a short message and an optional action. */
export function EmptyState({ icon: Icon, title, description, children, className, tone = "neutral" }: Props) {
  return (
    <div className={cn("flex flex-col items-center rounded-2xl border border-dashed bg-card/50 px-6 py-10 text-center motion-safe:animate-fade-in", className)}>
      <span className={cn("mb-4 grid size-12 place-items-center rounded-2xl", tone === "danger" ? "bg-destructive-soft text-destructive" : "bg-primary-soft text-primary-soft-foreground")}>
        <Icon className="size-6" aria-hidden />
      </span>
      <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}
