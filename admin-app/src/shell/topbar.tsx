"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { invalidateQueries, useQueryStatus } from "@/core/query";
import { fmtRelative } from "@/core/format";
import { getFeature } from "@/features/registry";

/** Page title + global data status + search. Replaces the old large heading block (saves ~100px). */
export function Topbar() {
  const pathname = usePathname();
  const feature = getFeature(pathname.split("/")[1] ?? "");
  const { fetching, updatedAt } = useQueryStatus();
  // Client clock, set after mount (reading Date.now() during render would be frozen by prerender).
  const [now, setNow] = useState(0);
  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const t = setInterval(() => setNow(Date.now()), 10_000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, []);

  return (
    <header className="sticky top-0 z-20 flex h-12 items-center gap-2 border-b bg-background/90 px-3 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <SidebarTrigger aria-label="Afficher ou masquer le menu" />
      <h1 className="min-w-0 truncate font-heading text-base">{feature?.title ?? "Console"}</h1>
      <div className="ml-auto flex items-center gap-1">
        <span className="tabular hidden text-xs text-muted-foreground sm:inline" aria-live="polite">
          {fetching ? "Actualisation…" : updatedAt && now ? `Mis à jour ${fmtRelative(new Date(updatedAt).toISOString(), now)}` : ""}
        </span>
        <Button variant="ghost" size="icon" aria-label="Tout actualiser" onClick={() => invalidateQueries("")}>
          <RefreshCw className={fetching ? "animate-spin" : undefined} aria-hidden />
        </Button>
        <Button variant="outline" size="sm" className="gap-2 text-muted-foreground" onClick={() => window.dispatchEvent(new Event("admin:palette"))}>
          <Search data-icon="inline-start" aria-hidden />
          <span className="hidden sm:inline">Rechercher</span>
          <kbd className="hidden rounded border bg-muted px-1 font-mono text-[10px] sm:inline">Ctrl K</kbd>
        </Button>
      </div>
    </header>
  );
}
