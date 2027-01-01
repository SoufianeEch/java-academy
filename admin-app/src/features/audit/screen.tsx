"use client";

import { useMemo } from "react";
import { Download } from "lucide-react";
import { DataTable, type Column } from "@/components/console/data-table";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/console/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { downloadCsv } from "@/core/csv";
import { fmtDateTime } from "@/core/format";
import { auditAction } from "@/core/labels";
import { useApi } from "@/core/use-api";
import { useUrlState } from "@/core/url-state";
import type { AuditEntry, AuditResponse } from "./types";

const action = auditAction;
const short = (v: unknown) => (v === null || v === undefined ? "–" : typeof v === "object" ? JSON.stringify(v) : String(v));
const who = (e: AuditEntry) => e.reason.match(/\[([^\]]+)\]/)?.[1] ?? e.source;

export default function AuditScreen() {
  const { data, error, loading, refresh } = useApi<AuditResponse>("admin/audit", { refreshMs: 30000 });
  const [query, setQuery] = useUrlState("q", "", 250);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.entries ?? []).filter((e) => !q || `${action(e.action)} ${e.target} ${who(e)}`.toLowerCase().includes(q));
  }, [data, query]);

  if (loading) return <LoadingBlock rows={6} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Journal indisponible."} onRetry={refresh} />;

  const columns: Column<AuditEntry>[] = [
    { id: "ts", header: "Date", sortValue: (e) => Date.parse(e.ts), className: "tabular whitespace-nowrap text-muted-foreground", cell: (e) => fmtDateTime(e.ts) },
    { id: "action", header: "Action", sortValue: (e) => action(e.action), className: "whitespace-nowrap font-medium", cell: (e) => action(e.action) },
    { id: "target", header: "Cible", className: "max-w-48 truncate font-mono text-xs", cell: (e) => e.target },
    { id: "change", header: "Avant → après", className: "hidden max-w-72 truncate font-mono text-xs text-muted-foreground @4xl/main:table-cell", cell: (e) => `${short(e.before)} → ${short(e.after)}` },
    { id: "who", header: "Auteur", sortValue: who, className: "hidden text-muted-foreground @2xl/main:table-cell", cell: who },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input className="w-full @xl/main:w-72" placeholder="Rechercher une action, une cible, un auteur" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Button className="ml-auto" variant="outline" size="sm" disabled={!rows.length}
          onClick={() => downloadCsv(`audit-${new Date().toISOString().slice(0, 10)}.csv`, ["Date", "Action", "Cible", "Avant", "Après", "Auteur"], rows.map((e) => [e.ts, action(e.action), e.target, short(e.before), short(e.after), who(e)]))}>
          <Download data-icon="inline-start" /> CSV
        </Button>
      </div>
      {rows.length === 0 ? <EmptyState title="Journal vide" hint="Les actions d'administration apparaîtront ici." /> : (
        <DataTable label="Journal d'audit" rows={rows} columns={columns} rowKey={(e) => String(e.id)} initialSort={{ id: "ts", dir: "desc" }} />
      )}
    </div>
  );
}
