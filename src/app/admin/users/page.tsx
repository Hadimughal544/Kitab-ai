import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { UsersTable } from "@/components/admin/users-table";
import { USER_SORTS, listUsers, type UserSort } from "@/lib/admin/queries";
import { requirePageAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Users" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function UsersPage(props: PageProps<"/admin/users">) {
  const { user: me } = await requirePageAdmin("/admin/users");
  const sp = await props.searchParams;

  // Anything unexpected in the URL falls back to a default instead of reaching the query.
  const sort: UserSort = USER_SORTS.find((s) => s === first(sp.sort)) ?? "createdAt";
  const dir = first(sp.dir) === "asc" ? "asc" : "desc";
  const role = first(sp.role) === "admin" || first(sp.role) === "user" ? (first(sp.role) as "admin" | "user") : undefined;
  const q = first(sp.q)?.slice(0, 100) ?? "";
  const page = Math.max(1, Number.parseInt(first(sp.page) ?? "1", 10) || 1);

  const { items, total, pages } = await listUsers({ q, role, sort, dir, page });

  return (
    <>
      <PageHeader title="Users" description="Search accounts, change roles, ban or remove people." />
      <UsersTable items={items} total={total} page={page} pages={pages} query={{ q, role: role ?? "", sort, dir }} currentUserId={me.id} />
    </>
  );
}
