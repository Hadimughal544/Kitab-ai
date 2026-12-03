"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BOARDS, REQUEST_STATUSES, type Board } from "@/db/schema";
import { useRunAction } from "@/hooks/use-run-action";
import { setRequestStatus } from "@/lib/admin/actions";
import type { AdminRequestRow } from "@/lib/admin/queries";
import { formatDate } from "@/lib/format";
import { MEDIUM_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

const STATUS_LABEL = { open: "Open", fulfilled: "Fulfilled", dismissed: "Dismissed" } as const;
const FILTERS = [{ value: "all", label: "All" }, ...REQUEST_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))];

export function RequestFilters({ current }: { current: string }) {
  return (
    <nav aria-label="Filter by status" className="mb-3 flex gap-1">
      {FILTERS.map((f) => (
        <Link
          key={f.value}
          href={f.value === "all" ? "/admin/requests" : `/admin/requests?status=${f.value}`}
          aria-current={current === f.value ? "page" : undefined}
          className={cn("rounded-md px-3 py-1.5 text-sm", current === f.value ? "bg-muted font-medium" : "text-muted-foreground hover:bg-muted/60")}
        >
          {f.label}
        </Link>
      ))}
    </nav>
  );
}

function StatusSelect({ request }: { request: AdminRequestRow }) {
  const [pending, run] = useRunAction();
  return (
    <Select
      value={request.status}
      disabled={pending}
      onValueChange={(status) => run(() => setRequestStatus({ requestId: request.id, status: status as AdminRequestRow["status"] }), "Status updated.")}
    >
      <SelectTrigger aria-label={`Status for ${request.subject}`} className="h-8 w-32">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {REQUEST_STATUSES.map((s) => (
          <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function RequestsTable({ requests }: { requests: AdminRequestRow[] }) {
  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader className="bg-muted/40">
          <TableRow>
            <TableHead>Book</TableHead>
            <TableHead>Board</TableHead>
            <TableHead className="text-right">Requests</TableHead>
            <TableHead>Last requested</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {requests.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No requests here.</TableCell>
            </TableRow>
          )}
          {requests.map((r) => (
            <TableRow key={r.id}>
              <TableCell>
                <p className="font-medium capitalize">{r.subject}</p>
                <p className="text-muted-foreground">
                  Class {r.classLevel} · {MEDIUM_LABELS[r.medium as keyof typeof MEDIUM_LABELS]}
                </p>
              </TableCell>
              <TableCell>{BOARDS[r.board as Board] ?? r.board}</TableCell>
              <TableCell className="text-right font-medium tabular-nums">{r.count}</TableCell>
              <TableCell className="text-muted-foreground">{formatDate(r.updatedAt)}</TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <StatusSelect request={r} />
                  {r.availableBookId !== null && r.status === "open" && <Badge variant="outline">Book exists</Badge>}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
