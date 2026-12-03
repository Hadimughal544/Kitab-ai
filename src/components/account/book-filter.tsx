"use client";

import { useRouter } from "next/navigation";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ALL = "all";

export function BookFilter({ books, value }: { books: { id: number; title: string }[]; value: number | null }) {
  const router = useRouter();
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor="book-filter" className="text-sm text-muted-foreground">
        Book
      </Label>
      <Select value={value ? String(value) : ALL} onValueChange={(v) => router.push(v === ALL ? "?" : `?book=${v}`)}>
        <SelectTrigger id="book-filter" className="h-9 w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All books</SelectItem>
          {books.map((b) => (
            <SelectItem key={b.id} value={String(b.id)}>
              {b.title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
