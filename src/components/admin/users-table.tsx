"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { UserActions } from "@/components/admin/user-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useUrlState } from "@/hooks/use-url-state";
import { formatDate } from "@/lib/format";
import type { AdminUserRow, UserSort } from "@/lib/admin/queries";
import { cn } from "@/lib/utils";

type Props = {
  items: AdminUserRow[];
  total: number;
  page: number;
  pages: number;
  query: { q: string; role: string; sort: UserSort; dir: "asc" | "desc" };
  currentUserId: string;
};

function SortHeader({ label, column, query, onSort }: { label: string; column: UserSort; query: Props["query"]; onSort: (c: UserSort) => void }) {
  const active = query.sort === column;
  const Icon = !active ? ArrowUpDown : query.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <Button variant="ghost" size="sm" className="-ml-2 h-7 gap-1 px-2 font-medium" onClick={() => onSort(column)} aria-label={`Sort by ${label}`}>
      {label}
      <Icon className={cn("size-3.5", !active && "text-muted-foreground")} aria-hidden />
    </Button>
  );
}

export function UsersTable({ items, total, page, pages, query, currentUserId }: Props) {
  const { set, pending } = useUrlState();
  const [search, setSearch] = useState(query.q);

  // Debounced so typing doesn't fire a server request per keystroke.
  useEffect(() => {
    if (search === query.q) return;
    const t = setTimeout(() => set({ q: search.trim() || null }), 300);
    return () => clearTimeout(t);
  }, [search, query.q, set]);

  const onSort = (column: UserSort) => set({ sort: column, dir: query.sort === column && query.dir === "asc" ? "desc" : "asc" });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" aria-hidden />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email" aria-label="Search users" className="h-9 pl-8" />
        </div>
        <Select value={query.role || "all"} onValueChange={(v) => set({ role: v === "all" ? null : v })}>
          <SelectTrigger aria-label="Filter by role" className="h-9 w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            <SelectItem value="user">Users</SelectItem>
            <SelectItem value="admin">Admins</SelectItem>
          </SelectContent>
        </Select>
        <p className="ml-auto text-muted-foreground" aria-live="polite">
          {total === 1 ? "1 user" : `${total} users`}
        </p>
      </div>

      <div className={cn("rounded-lg border transition-opacity", pending && "opacity-60")}>
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead><SortHeader label="User" column="name" query={query} onSort={onSort} /></TableHead>
              <TableHead><SortHeader label="Role" column="role" query={query} onSort={onSort} /></TableHead>
              <TableHead>Status</TableHead>
              <TableHead><SortHeader label="Joined" column="createdAt" query={query} onSort={onSort} /></TableHead>
              <TableHead className="w-10"><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                  No users match your search.
                </TableCell>
              </TableRow>
            )}
            {items.map((u) => (
              <TableRow key={u.id}>
                <TableCell>
                  <p className="truncate font-medium">{u.name}</p>
                  <p className="truncate text-muted-foreground">{u.email}</p>
                </TableCell>
                <TableCell>
                  <Badge variant={u.role === "admin" ? "default" : "secondary"}>{u.role === "admin" ? "Admin" : "User"}</Badge>
                </TableCell>
                <TableCell>
                  {u.banned ? (
                    <span title={u.banReason ?? undefined}>
                      <Badge variant="destructive">Banned</Badge>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Active</span>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">{formatDate(u.createdAt)}</TableCell>
                <TableCell className="text-right">
                  <UserActions user={u} isSelf={u.id === currentUserId} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-muted-foreground">
            Page {page} of {pages}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1 || pending} onClick={() => set({ page: page - 1 })}>
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled={page >= pages || pending} onClick={() => set({ page: page + 1 })}>
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
