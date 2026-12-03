"use client";

import { BookPlus } from "lucide-react";
import { RequestBookForm } from "@/components/request-book-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { Board } from "@/db/schema";

export function RequestBookDialog({ board, classLevel }: { board: Board; classLevel: number }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="lg" className="gap-2">
          <BookPlus aria-hidden />
          Request this book
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Request a book</DialogTitle>
          <DialogDescription>Tell us which subject you need for Class {classLevel}. The most requested books are added first.</DialogDescription>
        </DialogHeader>
        <RequestBookForm board={board} classLevel={classLevel} />
      </DialogContent>
    </Dialog>
  );
}
