import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { QuestionsChart } from "@/components/admin/questions-chart";
import { Stat } from "@/components/admin/stat";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getAnalytics } from "@/lib/admin/queries";
import { requirePageAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  await requirePageAdmin("/admin/analytics");
  const a = await getAnalytics();
  const notFound = a.outcomes.find((o) => o.key === "not_found");

  return (
    <>
      <PageHeader title="Analytics" description={`Last ${a.days} days.`} />
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Questions asked" value={a.total} />
        <Stat label="Signed-in users active" value={a.activeUsers} />
        <Stat label="Served from cache" value={`${a.cacheHitRate}%`} hint="Repeat questions answered without calling an AI provider" />
        <Stat label="Not found in the book" value={`${notFound?.percent ?? 0}%`} hint="High numbers suggest missing books or a strict threshold" />
      </dl>

      <section className="mt-6" aria-labelledby="per-day">
        <h2 id="per-day" className="mb-2 font-medium">Questions per day</h2>
        <div className="rounded-lg border p-4">
          {a.total === 0 ? <p className="py-10 text-center text-muted-foreground">No questions in this period yet.</p> : <QuestionsChart data={a.daily} />}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="outcomes">
          <h2 id="outcomes" className="mb-2 font-medium">Outcomes</h2>
          <ul className="divide-y rounded-lg border">
            {a.outcomes.map((o) => (
              <li key={o.key} className="flex items-center justify-between px-4 py-2.5">
                <span>{o.label}</span>
                <span className="tabular-nums text-muted-foreground">{o.total} · {o.percent}%</span>
              </li>
            ))}
          </ul>

          <h2 className="mt-6 mb-2 font-medium">AI providers used</h2>
          <ul className="divide-y rounded-lg border">
            {a.providers.length === 0 && <li className="px-4 py-6 text-center text-muted-foreground">No provider calls yet.</li>}
            {a.providers.map((p) => (
              <li key={p.provider} className="flex items-center justify-between px-4 py-2.5">
                <span className="truncate font-mono text-xs">{p.provider}</span>
                <span className="tabular-nums text-muted-foreground">{p.total}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="top-q">
          <h2 id="top-q" className="mb-2 font-medium">Most asked questions</h2>
          <div className="rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead>Question</TableHead>
                  <TableHead className="w-16 text-right">Times</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {a.topQuestions.length === 0 && (
                  <TableRow><TableCell colSpan={2} className="h-20 text-center text-muted-foreground">Nothing yet.</TableCell></TableRow>
                )}
                {a.topQuestions.map((q) => (
                  <TableRow key={q.question}>
                    <TableCell dir="auto" className="max-w-0 truncate">{q.question}</TableCell>
                    <TableCell className="text-right tabular-nums">{q.total}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      </div>
    </>
  );
}
