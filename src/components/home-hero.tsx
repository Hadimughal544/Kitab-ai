import { BookCheck, Languages, Quote } from "lucide-react";

const POINTS = [
  { icon: BookCheck, title: "Answers from your book", body: "Not from the internet." },
  { icon: Quote, title: "Chapter and page references", body: "Open the original text." },
  { icon: Languages, title: "Board-exam answers", body: "In English, اردو or Roman Urdu." },
];

/** Static, server-rendered intro for the book-picker step. */
export function HomeHero() {
  return (
    <section aria-labelledby="hero" className="relative pt-10 pb-8 sm:pt-16 sm:pb-12">
      {/* Soft wash from the theme tokens, so it adapts to light and dark. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-16 -z-10 h-72 bg-[radial-gradient(60%_60%_at_50%_0%,var(--primary-soft),transparent)] opacity-80" />
      <div className="mx-auto max-w-2xl text-center">
        <h1 id="hero" className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
          Ask your textbook <span className="text-primary">anything</span>
        </h1>
        <p className="mt-4 text-lg text-pretty text-muted-foreground">
          Pick your book, ask a question, and get an answer straight from its pages, with the chapter and page to prove it.
        </p>
      </div>
      <ul className="mx-auto mt-8 grid max-w-3xl gap-3 sm:grid-cols-3">
        {POINTS.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex items-start gap-3 rounded-2xl border bg-card/70 p-4 backdrop-blur-sm sm:flex-col sm:gap-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-soft-foreground">
              <Icon className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block text-sm font-semibold">{title}</span>
              <span className="block text-sm text-muted-foreground">{body}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
