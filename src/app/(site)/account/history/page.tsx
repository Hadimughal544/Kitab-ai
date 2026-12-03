import type { Metadata } from "next";
import { BookFilter } from "@/components/account/book-filter";
import { ClearHistory } from "@/components/account/clear-history";
import { EmptyState } from "@/components/account/empty-state";
import { HistoryItem } from "@/components/account/history-item";
import { Pager } from "@/components/account/pager";
import { requirePageUser } from "@/lib/auth/session";
import { listHistory, listHistoryBooks } from "@/lib/user/queries";

export const metadata: Metadata = { title: "History" };

const toInt = (v: string | string[] | undefined) => {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isInteger(n) && n > 0 ? n : undefined;
};

export default async function HistoryPage(props: PageProps<"/account/history">) {
  const { user } = await requirePageUser("/account/history");
  const params = await props.searchParams;
  const bookId = toInt(params.book);
  const page = toInt(params.page) ?? 1;
  const [{ items, total, pages }, books] = await Promise.all([listHistory(user.id, { bookId, page }), listHistoryBooks(user.id)]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-medium">History</h2>
          <p className="text-sm text-muted-foreground">{total === 1 ? "1 answer" : `${total} answers`}</p>
        </div>
        <div className="flex items-center gap-3">
          {books.length > 0 && <BookFilter books={books} value={bookId ?? null} />}
          {total > 0 && <ClearHistory />}
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No questions yet"
          description="Answers you get while signed in show up here, so you can find them again."
          action={{ href: "/", label: "Ask a question" }}
        />
      ) : (
        <div className="rounded-lg border px-4">
          {items.map((item) => (
            <HistoryItem key={item.id} item={item} />
          ))}
        </div>
      )}
      <Pager page={page} pages={pages} href={(p) => `?${bookId ? `book=${bookId}&` : ""}page=${p}`} />
    </div>
  );
}
