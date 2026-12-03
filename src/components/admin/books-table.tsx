"use client";

import { MoreHorizontal } from "lucide-react";
import { useState } from "react";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BOARDS, type Board } from "@/db/schema";
import { useRunAction } from "@/hooks/use-run-action";
import { deleteBook, renameBook, setBookPublished } from "@/lib/admin/actions";
import type { AdminBookRow } from "@/lib/admin/queries";
import { formatDate } from "@/lib/format";

const STATUS_VARIANT = { ready: "secondary", processing: "outline", failed: "destructive" } as const;

function BookRow({ book }: { book: AdminBookRow }) {
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const [title, setTitle] = useState(book.title);
  const [pending, run] = useRunAction();
  const close = () => setDialog(null);
  const ready = book.status === "ready";

  return (
    <TableRow>
      <TableCell>
        <p className="truncate font-medium">{book.title}</p>
        <p className="text-muted-foreground">
          {book.subject} · Class {book.classLevel} · {BOARDS[book.board as Board] ?? book.board}
        </p>
      </TableCell>
      <TableCell>
        <Badge variant={STATUS_VARIANT[book.status as keyof typeof STATUS_VARIANT] ?? "outline"} className="capitalize">
          {book.status}
        </Badge>
      </TableCell>
      <TableCell className="tabular-nums">{book.chunkCount}</TableCell>
      <TableCell>
        <Switch
          checked={book.published}
          disabled={pending || !ready}
          aria-label={`${book.published ? "Hide" : "Publish"} ${book.title}`}
          onCheckedChange={(published) => run(() => setBookPublished({ bookId: book.id, published }), published ? "Book is visible to students." : "Book hidden from students.")}
        />
      </TableCell>
      <TableCell className="text-muted-foreground">{formatDate(book.createdAt)}</TableCell>
      <TableCell className="text-right">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${book.title}`}>
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setDialog("rename")}>Rename…</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
              Delete…
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Dialog open={dialog === "rename"} onOpenChange={(open) => !open && close()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Rename book</DialogTitle>
              <DialogDescription>This is the title students see.</DialogDescription>
            </DialogHeader>
            <div className="space-y-2 text-left">
              <Label htmlFor={`title-${book.id}`}>Title</Label>
              <Input id={`title-${book.id}`} value={title} onChange={(e) => setTitle(e.target.value)} className="h-9" />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={close}>Cancel</Button>
              <Button disabled={pending || title.trim().length < 2} onClick={() => run(() => renameBook({ bookId: book.id, title }), "Book renamed.", close)}>
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AlertDialog open={dialog === "delete"} onOpenChange={(open) => !open && close()}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete “{book.title}”?</AlertDialogTitle>
              <AlertDialogDescription>
                This removes the book, its {book.chunkCount} text chunks, cached answers, and every student&apos;s history and saved answers for it. To re-add it you&apos;d have to ingest the PDF again. Hiding the book is the reversible alternative.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <Button variant="destructive" disabled={pending} onClick={() => run(() => deleteBook({ bookId: book.id }), "Book deleted.", close)}>
                Delete book
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </TableCell>
    </TableRow>
  );
}

export function BooksTable({ books }: { books: AdminBookRow[] }) {
  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader className="bg-muted/40">
          <TableRow>
            <TableHead>Book</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Chunks</TableHead>
            <TableHead>Visible</TableHead>
            <TableHead>Added</TableHead>
            <TableHead className="w-10"><span className="sr-only">Actions</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {books.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">No books yet. Ingest one with the command above.</TableCell>
            </TableRow>
          )}
          {books.map((book) => (
            <BookRow key={book.id} book={book} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
