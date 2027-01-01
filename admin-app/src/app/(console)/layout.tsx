import { AppSidebar } from "@/shell/app-sidebar";
import { CommandPalette } from "@/shell/command-palette";
import { Topbar } from "@/shell/topbar";
import { Warmup } from "@/shell/warmup";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <Topbar />
        {/* @container: children lay out by the space they actually get, not by the viewport. */}
        <main className="@container/main min-w-0 flex-1 p-3 sm:p-4">{children}</main>
      </SidebarInset>
      <CommandPalette />
      <Warmup />
    </SidebarProvider>
  );
}
