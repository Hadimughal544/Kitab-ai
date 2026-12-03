import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

type Props = { title: string; description: string; action?: { href: string; label: string } };

export function EmptyState({ title, description, action }: Props) {
  return (
    <div className="rounded-lg border border-dashed px-6 py-12 text-center">
      <h2 className="font-medium">{title}</h2>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action && (
        <Link href={action.href} className={buttonVariants({ className: "mt-4" })}>
          {action.label}
        </Link>
      )}
    </div>
  );
}
