import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/account/empty-state";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BOARDS } from "@/db/schema";
import { requirePageUser } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { MEDIUM_LABELS } from "@/lib/labels";
import { listMyRequests } from "@/lib/user/queries";

export const metadata: Metadata = { title: "Book requests" };

const STATUS_LABEL = { open: "Requested", fulfilled: "Added", dismissed: "Not planned" } as const;

export default async function RequestsPage() {
  const { user } = await requirePageUser("/account/requests");
  const requests = await listMyRequests(user.id);

  return (
    <div>
      <div className="mb-4">
        <h2 className="text-lg font-medium">Book requests</h2>
        <p className="text-sm text-muted-foreground">Books you asked for. The most requested ones are added first.</p>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          title="No requests yet"
          description="When your board and class have no book yet, you can request it from the home page."
          action={{ href: "/", label: "Find a book" }}
        />
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Book</TableHead>
                <TableHead>Board</TableHead>
                <TableHead>Requested</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <span className="font-medium capitalize">{r.subject}</span>
                    <span className="block text-muted-foreground">
                      Class {r.classLevel} · {MEDIUM_LABELS[r.medium]}
                    </span>
                  </TableCell>
                  <TableCell>{BOARDS[r.board]}</TableCell>
                  <TableCell>{formatDate(r.requestedAt)}</TableCell>
                  <TableCell>
                    {r.availableBookId ? (
                      <Link href={`/?book=${r.availableBookId}`} className={buttonVariants({ size: "sm" })}>
                        Available: open book
                      </Link>
                    ) : (
                      <Badge variant="secondary">{STATUS_LABEL[r.status]}</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
