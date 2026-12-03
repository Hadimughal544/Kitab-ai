import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { MobileNav } from "@/components/mobile-nav";
import { SITE_LINKS } from "@/components/site-links";
import { UserMenu } from "@/components/site/user-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { isAdmin } from "@/lib/auth/permissions";
import { getSession } from "@/lib/auth/session";

async function HeaderActions() {
  // First, and outside the try/catch below: it makes Next defer this to request time. Catching during
  // prerender would swallow Next's own "this is dynamic" signal and bake signed-out controls into the page.
  await connection();
  // Public pages must still render if the auth backend is misconfigured or down, so fall back to the
  // signed-out controls (and log why). Pages that REQUIRE a session still fail closed.
  const session = await getSession().catch((err) => {
    console.error("[site-header] session lookup failed", err);
    return null;
  });

  return (
    <>
      {session ? (
        <UserMenu name={session.user.name} email={session.user.email} isAdmin={isAdmin(session.user.role)} />
      ) : (
        <div className="hidden items-center gap-2 sm:flex">
          <Link href="/sign-in" className={buttonVariants({ variant: "ghost", size: "lg" })}>
            Sign in
          </Link>
          <Link href="/sign-up" className={buttonVariants({ size: "lg" })}>
            Create account
          </Link>
        </div>
      )}
      <MobileNav signedIn={!!session} />
    </>
  );
}

// The logo, nav and theme toggle are part of the static shell; only the session-dependent controls stream in.
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-2 px-4">
        <Logo />
        <nav aria-label="Main" className="ms-6 hidden items-center gap-1 sm:flex">
          {SITE_LINKS.slice(0, 1).map((l) => (
            <Link key={l.href} href={l.href} className="touch-target inline-flex items-center rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-1">
          <ThemeToggle />
          <Suspense fallback={<div className="h-9 w-24" aria-hidden />}>
            <HeaderActions />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
