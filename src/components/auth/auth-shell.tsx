import Link from "next/link";
import type { ReactNode } from "react";

type Props = { title: string; description: string; footerText: string; footerLink: { href: string; label: string }; children: ReactNode };

export function AuthShell({ title, description, footerText, footerLink, children }: Props) {
  return (
    <div className="w-full max-w-sm space-y-6">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
      <p className="text-sm text-muted-foreground">
        {footerText}{" "}
        <Link href={footerLink.href} className="font-medium text-foreground underline underline-offset-4 hover:text-primary">
          {footerLink.label}
        </Link>
      </p>
    </div>
  );
}
