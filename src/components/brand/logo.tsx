import Link from "next/link";
import { cn } from "@/lib/utils";

/** An open book with a bookmark ribbon: the product promise is "the exact page". Uses currentColor so it follows the theme. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={cn("size-7 shrink-0 text-primary", className)}>
      <path d="M3 7.5C8 6 12 6.5 16 9v16c-4-2.5-8-3-13-1.5z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M29 7.5C24 6 20 6.5 16 9v16c4-2.5 8-3 13-1.5z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M21 5.5V15l2-1.8 2 1.8V5.5z" fill="currentColor" />
    </svg>
  );
}

type LogoProps = { markOnly?: boolean; className?: string; href?: string | null };

export function Logo({ markOnly = false, className, href = "/" }: LogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      {markOnly ? <span className="sr-only">Kitab AI</span> : (
        <span className="font-heading text-xl font-semibold tracking-tight">
          Kitab <span className="font-normal text-muted-foreground">AI</span>
        </span>
      )}
    </span>
  );
  return href ? (
    <Link href={href} aria-label="Kitab AI home" className="touch-target inline-flex items-center rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
      {content}
    </Link>
  ) : (
    content
  );
}
