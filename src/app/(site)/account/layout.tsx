import type { Metadata } from "next";
import { AccountNav } from "@/components/account/account-nav";

export const metadata: Metadata = { title: { template: "%s · Account · Kitab AI", default: "Account" }, robots: { index: false } };

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 md:grid md:grid-cols-[11rem_1fr] md:gap-10">
      <aside className="mb-6 md:mb-0">
        <h1 className="mb-3 font-heading text-2xl font-semibold tracking-tight">Account</h1>
        <AccountNav />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
