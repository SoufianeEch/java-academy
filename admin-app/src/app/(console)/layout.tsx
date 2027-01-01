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
        <main className="app-main min-w-0 flex-1 p-3 sm:p-4">
          {/* .page-content is the named container: children lay out by the space they get, not by the window. */}
          <div className="page-content">{children}</div>
        </main>
      </SidebarInset>
      <CommandPalette />
      <Warmup />
    </SidebarProvider>
  );
}
