import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

type Props = { page: number; pages: number; href: (page: number) => string };

export function Pager({ page, pages, href }: Props) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-6 flex items-center justify-between text-sm">
      {page > 1 ? (
        <Link href={href(page - 1)} className={buttonVariants({ variant: "outline" })}>
          Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="text-muted-foreground">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} className={buttonVariants({ variant: "outline" })}>
          Next
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
