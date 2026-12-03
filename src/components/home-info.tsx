import { ChevronDown } from "lucide-react";

const STEPS = [
  { title: "Pick your book", body: "Choose your board and class, then the subject." },
  { title: "Ask in your own words", body: "English, اردو or Roman Urdu, as a short or long exam answer." },
  { title: "Check the source", body: "Every answer shows the chapter and page, and the original text." },
];

const FAQ = [
  { q: "Is it free?", a: "Yes. There are no payments and no ads. There is a daily question limit, higher if you sign in." },
  { q: "What if the answer isn't in my book?", a: "Kitab AI says so, instead of guessing. You can switch on general answers, which are clearly labelled as not from your textbook." },
  { q: "My book isn't listed.", a: "Choose your board and class, then use Request this book. The most requested books are added first." },
  { q: "Do I need an account?", a: "No. An account lets you keep your history, save answers for revision and set your defaults." },
];

/** Static explainer shown under the book picker for first-time visitors. */
export function HomeInfo() {
  return (
    <div className="mt-16 space-y-14 border-t pt-12">
      <section aria-labelledby="how">
        <h2 id="how" className="text-2xl font-semibold tracking-tight">
          How it works
        </h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-2xl border bg-card p-5 shadow-soft">
              <span className="grid size-8 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{i + 1}</span>
              <h3 className="mt-3 font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="faq">
        <h2 id="faq" className="text-2xl font-semibold tracking-tight">
          Questions
        </h2>
        {/* Native <details>: keyboard and screen-reader accessible with no JavaScript. */}
        <div className="mt-6 divide-y rounded-2xl border bg-card shadow-soft">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-5 py-1">
              <summary className="touch-target flex cursor-pointer list-none items-center justify-between gap-3 py-3 font-medium marker:hidden focus-visible:outline-2 [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <p className="pb-4 text-sm text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
