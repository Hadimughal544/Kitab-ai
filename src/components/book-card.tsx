import { Atom, BookOpen, Calculator, ChevronRight, Dna, FlaskConical, Globe, Landmark, Languages, Laptop } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MEDIUM_LABELS } from "@/lib/labels";
import type { CatalogBook } from "@/lib/schemas";

// Matches on the subject name; unknown subjects get the generic book icon.
const SUBJECT_KINDS: [RegExp, string][] = [
  [/physic/i, "physics"],
  [/chem/i, "chemistry"],
  [/bio/i, "biology"],
  [/math|algebra|geometry/i, "maths"],
  [/urdu|english|language|grammar/i, "language"],
  [/history|pak|islamiat|civic|social/i, "social"],
  [/geograph|environment/i, "geography"],
  [/computer|ict|informat/i, "computer"],
];

export function SubjectIcon({ subject, className }: { subject: string; className?: string }) {
  const kind = SUBJECT_KINDS.find(([re]) => re.test(subject))?.[1];
  const props = { className, "aria-hidden": true } as const;
  switch (kind) {
    case "physics": return <Atom {...props} />;
    case "chemistry": return <FlaskConical {...props} />;
    case "biology": return <Dna {...props} />;
    case "maths": return <Calculator {...props} />;
    case "language": return <Languages {...props} />;
    case "social": return <Landmark {...props} />;
    case "geography": return <Globe {...props} />;
    case "computer": return <Laptop {...props} />;
    default: return <BookOpen {...props} />;
  }
}

export function BookCard({ book, onSelect }: { book: CatalogBook; onSelect: (book: CatalogBook) => void }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(book)}
      className="group flex w-full touch-manipulation flex-col gap-4 rounded-2xl border bg-card p-5 text-left shadow-soft transition-all outline-none hover:border-primary/40 hover:shadow-lift focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.99] motion-safe:hover:-translate-y-0.5"
    >
      <span className="flex items-start justify-between gap-3">
        <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary-soft-foreground">
          <SubjectIcon subject={book.subject} className="size-6" />
        </span>
        <ChevronRight className="mt-1 size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
      </span>
      <span className="space-y-1">
        <span className="block text-lg leading-snug font-semibold tracking-tight">{book.title}</span>
        <span className="block text-sm text-muted-foreground">
          {book.subject} · Class {book.classLevel}
        </span>
      </span>
      <Badge variant="secondary" className="w-fit">
        {MEDIUM_LABELS[book.medium]}
      </Badge>
    </button>
  );
}
