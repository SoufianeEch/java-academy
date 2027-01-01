"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronsUpDown, LogOut } from "lucide-react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarHeader,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarRail,
} from "@/components/ui/sidebar";
import { ThemeToggle } from "@/shell/theme-toggle";
import { features } from "@/features/registry";
import { prefetchQuery } from "@/core/query";
import { canSee, resetSession, useSession } from "@/core/use-session";

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const session = useSession();
  const role = session?.user?.role;
  const visible = features.filter((f) => canSee(f.permission, session));

  async function logout() {
    await fetch("/api/session", { method: "DELETE" });
    resetSession();
    toast.success("Déconnecté");
    router.replace("/login");
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-1.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-md border font-heading text-sm" aria-hidden>L</span>
          <div className="min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
            <div className="font-heading text-sm">Learn Academy</div>
            <div className="text-xs text-muted-foreground">Console · {session?.target ?? "…"}</div>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {visible.map((f) => (
                <SidebarMenuItem key={f.id}>
                  <SidebarMenuButton
                    tooltip={f.title}
                    isActive={pathname === `/${f.id}`}
                    onPointerEnter={() => { f.preload?.(); f.prefetch?.forEach((p) => prefetchQuery(p)); }}
                    render={<Link href={`/${f.id}`} />}
                  >
                    <f.icon />
                    <span>{f.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <div className="flex items-center gap-1 group-data-[collapsible=icon]:flex-col">
          <DropdownMenu>
            <DropdownMenuTrigger render={<SidebarMenuButton size="lg" className="flex-1" />}>
              <span className="grid size-7 shrink-0 place-items-center rounded-md bg-muted text-xs font-medium uppercase">{session?.user?.username?.[0] ?? "?"}</span>
              <span className="min-w-0 flex-1 text-left leading-tight">
                <span className="block truncate text-sm">{session?.user?.username ?? "…"}</span>
                <span className="block truncate text-xs text-muted-foreground">{role === "admin" ? "Administrateur" : role === "moderator" ? "Modérateur" : ""}</span>
              </span>
              <ChevronsUpDown className="size-4 text-muted-foreground" aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" className="w-56">
              <DropdownMenuLabel>Connecté en tant que {session?.user?.username}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => void logout()}>
                <LogOut /> Se déconnecter
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <ThemeToggle />
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
