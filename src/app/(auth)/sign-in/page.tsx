import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/sign-in-form";
import { safeNext } from "@/lib/auth/redirect";
import { getEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

async function SignIn({ searchParams }: { searchParams: PageProps<"/sign-in">["searchParams"] }) {
  const { next } = await searchParams;
  const target = safeNext(Array.isArray(next) ? next[0] : next);
  const googleEnabled = !!getEnv().googleClientId;
  return (
    <AuthShell
      title="Sign in"
      description="Pick up where you left off."
      footerText="New to Kitab AI?"
      footerLink={{ href: `/sign-up?next=${encodeURIComponent(target)}`, label: "Create an account" }}
    >
      <SignInForm next={target} googleEnabled={googleEnabled} />
    </AuthShell>
  );
}

export default function Page(props: PageProps<"/sign-in">) {
  return (
    <Suspense>
      <SignIn searchParams={props.searchParams} />
    </Suspense>
  );
}
