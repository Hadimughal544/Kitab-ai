import type { Metadata } from "next";
import { BooksTable } from "@/components/admin/books-table";
import { PageHeader } from "@/components/admin/page-header";
import { listBooks } from "@/lib/admin/queries";
import { requirePageAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Books" };

export default async function BooksPage() {
  await requirePageAdmin("/admin/books");
  const books = await listBooks();

  return (
    <>
      <PageHeader title="Books" description="Hide a book to take it offline without losing it. Deleting is permanent." />
      <div className="mb-4 rounded-lg border bg-muted/30 px-4 py-3">
        <p className="font-medium">Adding a book</p>
        <p className="mt-0.5 text-muted-foreground">
          PDFs are processed on your own computer, not here, because the free hosting limits are too short for it. Run:
        </p>
        <pre className="mt-2 overflow-x-auto rounded-md bg-background px-3 py-2 font-mono text-xs">
          npm run ingest -- --file books/your-book.pdf --board punjab --class 9 --subject Physics --title &quot;Physics 9&quot; --medium english
        </pre>
      </div>
      <BooksTable books={books} />
    </>
  );
}
