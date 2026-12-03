"use client";

import { usePathname } from "next/navigation";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { ADMIN_NAV } from "./admin-nav";

export function AdminBreadcrumb() {
  const pathname = usePathname();
  const current = ADMIN_NAV.find((i) => i.href !== "/admin" && pathname.startsWith(i.href));
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          {current ? <BreadcrumbLink href="/admin">Admin</BreadcrumbLink> : <BreadcrumbPage>Admin</BreadcrumbPage>}
        </BreadcrumbItem>
        {current && (
          <>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{current.label}</BreadcrumbPage>
            </BreadcrumbItem>
          </>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
