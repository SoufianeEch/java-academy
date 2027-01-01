"use client";

import { useMemo } from "react";
import { Download } from "lucide-react";
import { DataTable, type Column } from "@/blocks/data-table";
import { Stack, Toolbar } from "@/blocks/layout";
import { SearchField } from "@/blocks/search-field";
import { EmptyState, ErrorState, LoadingBlock } from "@/blocks/states";
import { StatusBadge } from "@/blocks/status-badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { downloadCsv } from "@/core/csv";
import { inDateSpan, useFilters } from "@/core/filters";
import { fmtDateTime, fmtNumber } from "@/core/format";
import { auditAction } from "@/core/labels";
import { useApi } from "@/core/use-api";
import { useUrlState } from "@/core/url-state";
import type { AuditEntry, AuditResponse } from "./types";
import "./audit.css";

const SOURCES = { all: "Toutes sources", ui: "Console", ai: "Assistant IA" };
const short = (v: unknown) => (v === null || v === undefined ? "–" : typeof v === "object" ? JSON.stringify(v) : String(v));
const who = (e: AuditEntry) => e.reason.match(/\[([^\]]+)\]/)?.[1] ?? e.source;

export default function AuditScreen() {
  const { dates } = useFilters();
  const { data, error, loading, refresh } = useApi<AuditResponse>("admin/audit", { refreshMs: 30000 });
  const [query, setQuery] = useUrlState("q", "", 250);
  const [source, setSource] = useUrlState("source", "all");
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.entries ?? []).filter((e) =>
      inDateSpan(e.ts, dates) && (source === "all" || e.source === source) && (!q || `${auditAction(e.action)} ${e.target} ${who(e)}`.toLowerCase().includes(q)));
  }, [data, query, source, dates]);

  if (loading) return <LoadingBlock rows={6} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Journal indisponible."} onRetry={refresh} />;

  const columns: Column<AuditEntry>[] = [
    { id: "ts", header: "Date", sortValue: (e) => Date.parse(e.ts), nowrap: true, muted: true, cell: (e) => fmtDateTime(e.ts) },
    { id: "action", header: "Action", sortValue: (e) => auditAction(e.action), nowrap: true, className: "audit-action", cell: (e) => auditAction(e.action) },
    { id: "target", header: "Cible", grow: true, cell: (e) => e.target },
    { id: "change", header: "Avant → après", hideBelow: "xl", muted: true, className: "audit-change", cell: (e) => `${short(e.before)} → ${short(e.after)}` },
    { id: "source", header: "Source", hideBelow: "lg", cell: (e) => <StatusBadge tone={e.source === "ai" ? "info" : "neutral"}>{SOURCES[e.source as keyof typeof SOURCES] ?? e.source}</StatusBadge> },
    { id: "who", header: "Auteur", sortValue: who, hideBelow: "md", muted: true, cell: who },
  ];

  return (
    <Stack className="audit-screen">
      <Toolbar summary={<><span className="toolbar__count">{fmtNumber(rows.length)} entrées</span><Button variant="outline" size="sm" disabled={!rows.length}
        onClick={() => downloadCsv(`audit-${new Date().toISOString().slice(0, 10)}.csv`, ["Date", "Action", "Cible", "Avant", "Après", "Source", "Auteur"], rows.map((e) => [e.ts, auditAction(e.action), e.target, short(e.before), short(e.after), e.source, who(e)]))}>
        <Download data-icon="inline-start" /> CSV</Button></>}>
        <SearchField placeholder="Action, cible ou auteur" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Select value={source} onValueChange={(v) => setSource(String(v))} items={SOURCES}>
          <SelectTrigger className="audit-filter--source" aria-label="Source"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(SOURCES).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
        </Select>
      </Toolbar>
      {rows.length === 0 ? <EmptyState title="Aucune action" hint="Les actions d'administration de la période apparaîtront ici." />
        : <DataTable label="Journal d'audit" rows={rows} columns={columns} rowKey={(e) => String(e.id)} initialSort={{ id: "ts", dir: "desc" }} />}
    </Stack>
  );
}
