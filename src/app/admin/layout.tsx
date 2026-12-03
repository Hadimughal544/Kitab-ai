import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminBreadcrumb } from "@/components/admin/admin-breadcrumb";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { TooltipProvider } from "@/components/ui/tooltip";
import { requirePageAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: { template: "%s · Admin · Kitab AI", default: "Admin · Kitab AI" }, robots: { index: false } };

// Layouts don't re-render when moving between pages, so this is a first line of defence for a fresh visit.
// Every page and every query/action re-checks the role on its own.
async function AdminGate({ children }: { children: React.ReactNode }) {
  await requirePageAdmin("/admin");
  return children;
}

function GateFallback() {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      <Skeleton className="h-7 w-48" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider>
      <SidebarProvider>
        <AdminSidebar />
        <SidebarInset className="text-sm">
          <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger aria-label="Toggle sidebar" />
            <Separator orientation="vertical" className="h-4" />
            <AdminBreadcrumb />
          </header>
          <div className="flex-1 p-4 md:p-6">
            <Suspense fallback={<GateFallback />}>
              <AdminGate>{children}</AdminGate>
            </Suspense>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
