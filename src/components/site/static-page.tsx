import type { ReactNode } from "react";

type Props = { title: string; intro?: string; updated?: string; children: ReactNode };

/** Shared layout for plain text pages: one h1, readable line length, consistent heading rhythm. */
export function StaticPage({ title, intro, updated, children }: Props) {
  return (
    <article className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
      <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance">{title}</h1>
      {intro && <p className="mt-3 text-lg text-muted-foreground">{intro}</p>}
      {updated && <p className="mt-2 text-sm text-muted-foreground">Last updated {updated}</p>}
      <div className="mt-8 space-y-8 leading-7 [&_h2]:mb-2 [&_h2]:font-heading [&_h2]:text-xl [&_h2]:font-medium [&_li]:ms-5 [&_li]:list-disc [&_li]:mt-1 [&_p+p]:mt-3 [&_ul]:mt-2">
        {children}
      </div>
    </article>
  );
}
