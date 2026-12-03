"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Logo } from "@/components/brand/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { SITE_LINKS } from "@/components/site-links";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

/** Secondary navigation for phones: keeps the top bar to the logo, theme and account. */
export function MobileNav({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Open menu" className="sm:hidden">
          <Menu className="size-5" aria-hidden />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-72">
        <SheetHeader className="border-b">
          <SheetTitle>
            <Logo href={null} />
          </SheetTitle>
          <SheetDescription className="sr-only">Site navigation</SheetDescription>
        </SheetHeader>
        <nav aria-label="Site" className="flex flex-col gap-1 px-4">
          {SITE_LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={close} className="touch-target flex items-center rounded-xl px-3 py-2.5 text-base font-medium hover:bg-muted">
              {l.label}
            </Link>
          ))}
        </nav>
        {!signedIn && (
          <div className="mt-auto flex flex-col gap-2 p-4">
            <Link href="/sign-in" onClick={close} className={buttonVariants({ variant: "outline", size: "lg" })}>
              Sign in
            </Link>
            <Link href="/sign-up" onClick={close} className={buttonVariants({ size: "lg" })}>
              Create account
            </Link>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
