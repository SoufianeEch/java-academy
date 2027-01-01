"use client";

import { ShieldCheck } from "lucide-react";
import { ConfirmAction } from "@/components/console/confirm-action";
import { DataTable, type Column } from "@/components/console/data-table";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/console/states";
import { StatusBadge } from "@/components/console/status-badge";
import { Button } from "@/components/ui/button";
import { api } from "@/core/api";
import { fmtDateTime } from "@/core/format";
import { act } from "@/core/notify";
import { useApi } from "@/core/use-api";

type Block = { value: string; type: "email" | "ip"; reason: string; blockedAt: string };
type BlockedResponse = { ok: boolean; emails: Block[]; ips: Block[] };

/** Everything currently blocked (e-mails and IP fingerprints) with one-click unblock. */
export function BlockedTab() {
  const { data, error, loading, refresh } = useApi<BlockedResponse>("admin/blocked", { refreshMs: 30000 });
  if (loading) return <LoadingBlock rows={3} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Blocages indisponibles."} onRetry={refresh} />;
  const rows: Block[] = [...data.emails.map((b) => ({ ...b, type: "email" as const })), ...data.ips.map((b) => ({ ...b, type: "ip" as const }))];
  if (!rows.length) return <EmptyState title="Aucun blocage" hint="Les e-mails et adresses IP bloqués apparaissent ici." />;

  const unblock = async (b: Block) => {
    if (await act(() => api.post("admin/unblock", { type: b.type, value: b.value }), `${b.value} débloqué`)) void refresh();
  };
  const columns: Column<Block>[] = [
    { id: "type", header: "Type", sortValue: (b) => b.type, cell: (b) => <StatusBadge tone={b.type === "ip" ? "warn" : "neutral"}>{b.type === "ip" ? "IP" : "E-mail"}</StatusBadge> },
    { id: "value", header: "Valeur", sortValue: (b) => b.value, className: "max-w-0 w-full", cell: (b) => <span className="block truncate font-mono text-xs">{b.value}</span> },
    { id: "reason", header: "Motif", className: "hidden max-w-56 truncate text-muted-foreground @3xl/main:table-cell", cell: (b) => b.reason || "–" },
    { id: "at", header: "Depuis", sortValue: (b) => Date.parse(b.blockedAt), className: "hidden whitespace-nowrap text-muted-foreground @2xl/main:table-cell", cell: (b) => fmtDateTime(b.blockedAt) },
    { id: "act", header: "", align: "right", cell: (b) => (
      <ConfirmAction destructive={false} trigger={<Button variant="outline" size="sm"><ShieldCheck data-icon="inline-start" /> Débloquer</Button>} title="Débloquer ?" description={`${b.value} retrouvera l'accès.`} confirmLabel="Débloquer" onConfirm={() => unblock(b)} />
    ) },
  ];
  return <DataTable label="Blocages" rows={rows} columns={columns} rowKey={(b) => `${b.type}:${b.value}`} initialSort={{ id: "at", dir: "desc" }} />;
}
