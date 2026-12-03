import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { Stat } from "@/components/admin/stat";
import { BOARDS } from "@/db/schema";
import { getOverview } from "@/lib/admin/queries";
import { requirePageAdmin } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  await requirePageAdmin("/admin");
  const o = await getOverview();

  return (
    <>
      <PageHeader title="Overview" description="What's happening across Kitab AI." />
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Users" value={o.users} />
        <Stat label="Books live" value={o.readyBooks} />
        <Stat label="Questions, last 7 days" value={o.questionsThisWeek} />
        <Stat label="Not found, last 7 days" value={`${o.notFoundRate}%`} hint="Share of questions the book couldn't answer" />
      </dl>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="latest-users">
          <div className="mb-2 flex items-center justify-between">
            <h2 id="latest-users" className="font-medium">Latest sign-ups</h2>
            <Link href="/admin/users" className="text-muted-foreground hover:text-foreground">View all</Link>
          </div>
          <ul className="divide-y rounded-lg border">
            {o.latestUsers.length === 0 && <li className="px-4 py-6 text-center text-muted-foreground">No users yet.</li>}
            {o.latestUsers.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{u.name}</span>
                  <span className="block truncate text-muted-foreground">{u.email}</span>
                </span>
                <span className="shrink-0 text-muted-foreground">{formatDate(u.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="top-requests">
          <div className="mb-2 flex items-center justify-between">
            <h2 id="top-requests" className="font-medium">Most requested books</h2>
            <Link href="/admin/requests" className="text-muted-foreground hover:text-foreground">View all</Link>
          </div>
          <ul className="divide-y rounded-lg border">
            {o.topRequests.length === 0 && <li className="px-4 py-6 text-center text-muted-foreground">No open requests.</li>}
            {o.topRequests.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate font-medium capitalize">{r.subject}</span>
                  <span className="block truncate text-muted-foreground">Class {r.classLevel} · {BOARDS[r.board]}</span>
                </span>
                <span className="shrink-0 tabular-nums">{r.count} {r.count === 1 ? "request" : "requests"}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
