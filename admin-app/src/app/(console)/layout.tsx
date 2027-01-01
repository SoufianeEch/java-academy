import { AppSidebar } from "@/shell/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-12 items-center gap-2 border-b px-4">
          <SidebarTrigger aria-label="Afficher ou masquer le menu" />
        </header>
        <div className="mx-auto w-full max-w-[1400px] p-4 sm:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
