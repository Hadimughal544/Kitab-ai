"use client";

import "./globals.css";

// Replaces the root layout when it fails, so it needs its own <html> and no providers.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh items-center justify-center bg-background p-4 text-foreground">
        <main className="max-w-md space-y-3">
          <h1 className="text-2xl font-semibold">Kitab AI is having trouble</h1>
          <p className="text-muted-foreground">Please reload the page. If it keeps happening, try again a little later.</p>
          <button onClick={reset} className="rounded-lg bg-primary px-4 py-2 text-primary-foreground">
            Reload
          </button>
        </main>
      </body>
    </html>
  );
}
