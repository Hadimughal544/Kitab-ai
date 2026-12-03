import type { Metadata } from "next";
import { EmptyState } from "@/components/account/empty-state";
import { HistoryItem } from "@/components/account/history-item";
import { Pager } from "@/components/account/pager";
import { requirePageUser } from "@/lib/auth/session";
import { listHistory, type HistoryRow } from "@/lib/user/queries";

export const metadata: Metadata = { title: "Saved answers" };

export default async function SavedPage(props: PageProps<"/account/saved">) {
  const { user } = await requirePageUser("/account/saved");
  const raw = Number((await props.searchParams).page);
  const page = Number.isInteger(raw) && raw > 0 ? raw : 1;
  const { items, pages } = await listHistory(user.id, { savedOnly: true, page });

  // Grouped by book so revision is by subject.
  const byBook = new Map<string, HistoryRow[]>();
  for (const item of items) byBook.set(item.bookTitle, [...(byBook.get(item.bookTitle) ?? []), item]);

  return (
    <div>
      <div className="mb-4">
        <h2 className="text-lg font-medium">Saved answers</h2>
        <p className="text-sm text-muted-foreground">Your revision list. Save an answer from the chat or from your history.</p>
      </div>

      {items.length === 0 ? (
        <EmptyState title="Nothing saved yet" description="Use Save under any answer to keep it here." action={{ href: "/", label: "Ask a question" }} />
      ) : (
        <div className="space-y-6">
          {[...byBook].map(([title, rows]) => (
            <section key={title} aria-label={title}>
              <h3 className="mb-2 font-heading text-base font-medium">{title}</h3>
              <div className="rounded-lg border px-4">
                {rows.map((item) => (
                  <HistoryItem key={item.id} item={item} showBook={false} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      <Pager page={page} pages={pages} href={(p) => `?page=${p}`} />
    </div>
  );
}
