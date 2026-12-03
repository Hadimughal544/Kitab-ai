import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { safeNext } from "@/lib/auth/redirect";
import { getEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Create account", robots: { index: false } };

async function SignUp({ searchParams }: { searchParams: PageProps<"/sign-up">["searchParams"] }) {
  const { next } = await searchParams;
  const target = safeNext(Array.isArray(next) ? next[0] : next);
  const googleEnabled = !!getEnv().googleClientId;
  return (
    <AuthShell
      title="Create your account"
      description="Save answers, keep your history and set your defaults."
      footerText="Already have an account?"
      footerLink={{ href: `/sign-in?next=${encodeURIComponent(target)}`, label: "Sign in" }}
    >
      <SignUpForm next={target} googleEnabled={googleEnabled} />
    </AuthShell>
  );
}

export default function Page(props: PageProps<"/sign-up">) {
  return (
    <Suspense>
      <SignUp searchParams={props.searchParams} />
    </Suspense>
  );
}
