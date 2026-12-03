import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { RequestFilters, RequestsTable } from "@/components/admin/requests-table";
import { REQUEST_STATUSES } from "@/db/schema";
import { listRequests } from "@/lib/admin/queries";
import { requirePageAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Book requests" };

export default async function RequestsPage(props: PageProps<"/admin/requests">) {
  await requirePageAdmin("/admin/requests");
  const raw = (await props.searchParams).status;
  const status = REQUEST_STATUSES.find((s) => s === (Array.isArray(raw) ? raw[0] : raw));
  const requests = await listRequests(status);

  return (
    <>
      <PageHeader title="Book requests" description="Books students asked for, most requested first. Use this to decide what to ingest next." />
      <RequestFilters current={status ?? "all"} />
      <RequestsTable requests={requests} />
    </>
  );
}
