import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { SITE_LINKS } from "@/components/site-links";
import { DISCLAIMER } from "@/lib/labels";

// Optional: set NEXT_PUBLIC_GITHUB_URL to show a link to the repository.
const GITHUB_URL = process.env.NEXT_PUBLIC_GITHUB_URL;

function GithubMark() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-4">
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a10.9 10.9 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z" />
    </svg>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t bg-card/50">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 text-sm text-muted-foreground md:grid-cols-[1fr_auto]">
        <div className="max-w-md space-y-3">
          <Logo />
          <p>{DISCLAIMER}</p>
          <p>Textbook content belongs to its respective boards. Kitab AI is an independent project and is not affiliated with any board.</p>
        </div>
        <nav aria-label="Footer" className="md:text-right">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 md:justify-end">
            {SITE_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex touch-target items-center transition-colors hover:text-foreground">
                  {l.label}
                </Link>
              </li>
            ))}
            {GITHUB_URL && (
              <li>
                <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="inline-flex touch-target items-center gap-1.5 transition-colors hover:text-foreground">
                  <GithubMark />
                  GitHub
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            )}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
