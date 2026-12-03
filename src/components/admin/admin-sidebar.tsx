import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { AdminNav } from "@/components/admin/admin-nav";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { getSession } from "@/lib/auth/session";

async function SignedInAs() {
  const session = await getSession();
  if (!session) return null;
  return (
    <div className="px-2 py-1.5 text-xs">
      <p className="truncate font-medium">{session.user.name}</p>
      <p className="truncate text-muted-foreground">{session.user.email}</p>
    </div>
  );
}

export function AdminSidebar() {
  return (
    <Sidebar>
      <SidebarHeader className="px-4 py-3">
        <Logo href="/admin" />
      </SidebarHeader>
      <SidebarContent>
        <AdminNav />
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/">
                <ArrowLeft />
                <span>Back to site</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <Suspense>
          <SignedInAs />
        </Suspense>
      </SidebarFooter>
    </Sidebar>
  );
}
