"use client";

import { RefreshCw } from "lucide-react";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/console/states";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtDateTime } from "@/core/format";
import { useApi } from "@/core/use-api";
import type { AuditResponse } from "./types";

const ACTIONS: Record<string, string> = {
  block_email: "E-mail bloqué",
  unblock_email: "E-mail débloqué",
  block_ip: "IP bloquée",
  unblock_ip: "IP débloquée",
  toggle_flag: "Option modifiée",
  toggle_service: "Service modifié",
  delete_review: "Avis supprimé",
  power_on: "Plateforme remise en ligne",
  power_off: "Plateforme mise hors ligne",
  update_limits: "Limites modifiées",
  update_platform: "Plateforme modifiée",
};

const short = (v: unknown) => (v === null || v === undefined ? "–" : typeof v === "object" ? JSON.stringify(v) : String(v));

export default function AuditScreen() {
  const { data, error, loading, refreshing, refresh } = useApi<AuditResponse>("admin/audit", { refreshMs: 30000 });

  if (loading) return <LoadingBlock rows={6} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Journal indisponible."} onRetry={refresh} />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={refreshing}>
          <RefreshCw data-icon="inline-start" className={refreshing ? "animate-spin" : undefined} /> Actualiser
        </Button>
      </div>
      {data.entries.length === 0 ? (
        <EmptyState title="Journal vide" hint="Les actions d'administration apparaîtront ici." />
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Cible</TableHead>
                <TableHead className="hidden lg:table-cell">Avant → après</TableHead>
                <TableHead className="hidden md:table-cell">Auteur</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.entries.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="tabular text-muted-foreground">{fmtDateTime(e.ts)}</TableCell>
                  <TableCell className="font-medium">{ACTIONS[e.action] ?? e.action}</TableCell>
                  <TableCell className="max-w-48 truncate font-mono text-xs">{e.target}</TableCell>
                  <TableCell className="hidden font-mono text-xs text-muted-foreground lg:table-cell">{short(e.before)} → {short(e.after)}</TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">{e.reason.match(/\[([^\]]+)\]/)?.[1] ?? e.source}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
