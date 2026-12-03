import type { ReactNode } from "react";

/** A titled block used on settings pages: heading and help text on the left, the form on the right. */
export function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 border-b py-8 first:pt-0 last:border-b-0 lg:grid-cols-[14rem_1fr] lg:gap-10">
      <div>
        <h2 className="text-base font-medium">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="max-w-md">{children}</div>
    </section>
  );
}
