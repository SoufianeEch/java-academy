"use client";

import { useMemo, useState } from "react";
import { RefreshCw, ShieldBan, ShieldCheck, Unplug } from "lucide-react";
import { ConfirmAction } from "@/components/console/confirm-action";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/console/states";
import { StatusBadge } from "@/components/console/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/core/api";
import { fmtNumber, fmtRelative } from "@/core/format";
import { act } from "@/core/notify";
import { useApi } from "@/core/use-api";
import type { UsersResponse } from "./types";

const typeItems = { all: "Tous les types", verified: "Vérifiés", guest: "Invités", blocked: "Bloqués" };

export default function UsersScreen() {
  const { data, error, loading, refreshing, refresh } = useApi<UsersResponse>("admin/users", { refreshMs: 30000 });
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.users ?? []).filter((u) => {
      if (type === "blocked" ? !u.blocked : type !== "all" && u.type !== type) return false;
      return !q || u.email.toLowerCase().includes(q);
    });
  }, [data, query, type]);

  if (loading) return <LoadingBlock rows={6} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Utilisateurs indisponibles."} onRetry={refresh} />;

  const toggleBlock = async (email: string, blocked: boolean) => {
    const done = blocked
      ? await act(() => api.post("admin/unblock", { type: "email", value: email }), `${email} débloqué`)
      : await act(() => api.post("admin/block", { type: "email", value: email, reason: "Modération" }), `${email} bloqué`);
    if (done) void refresh();
  };
  const disconnect = async (email: string) => {
    await act(() => api.post("admin/disconnect", { email }), `${email} déconnecté`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input className="w-full sm:w-72" placeholder="Rechercher un e-mail" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Select value={type} onValueChange={(v) => setType(String(v))} items={typeItems}>
          <SelectTrigger className="w-44" aria-label="Filtrer par type"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(typeItems).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
        </Select>
        <div className="ml-auto flex items-center gap-3 text-sm text-muted-foreground">
          <span className="tabular">{fmtNumber(rows.length)} sur {fmtNumber(data.count)}</span>
          <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={refreshing}>
            <RefreshCw data-icon="inline-start" className={refreshing ? "animate-spin" : undefined} /> Actualiser
          </Button>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="Aucun utilisateur" hint="Aucun compte ne correspond à ces filtres." />
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Utilisateur</TableHead>
                <TableHead className="hidden md:table-cell">Activité</TableHead>
                <TableHead className="tabular hidden text-right lg:table-cell">Visites</TableHead>
                <TableHead className="tabular hidden text-right lg:table-cell">Avis</TableHead>
                <TableHead>Signaux</TableHead>
                <TableHead className="w-24 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((u) => (
                <TableRow key={u.email}>
                  <TableCell>
                    <div className="truncate font-medium">{u.email}</div>
                    <div className="text-xs text-muted-foreground">{u.type === "verified" ? "vérifié" : "invité"}</div>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">vu {fmtRelative(u.lastSeen)}</TableCell>
                  <TableCell className="tabular hidden text-right lg:table-cell">{fmtNumber(u.visitCount)}</TableCell>
                  <TableCell className="tabular hidden text-right lg:table-cell">{fmtNumber(u.reviewCount)}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {u.blocked ? <StatusBadge tone="bad">Bloqué</StatusBadge> : null}
                      {u.sharedIp ? <StatusBadge tone="warn">IP partagée ({u.sharedIpAccounts})</StatusBadge> : null}
                      {u.ipChanged ? <StatusBadge tone="warn">IP changée</StatusBadge> : null}
                      {!u.blocked && !u.sharedIp && !u.ipChanged ? <span className="text-xs text-muted-foreground">–</span> : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <ConfirmAction
                        destructive={false}
                        trigger={<Button variant="ghost" size="icon-sm" aria-label={`Déconnecter ${u.email}`}><Unplug /></Button>}
                        title="Déconnecter cet utilisateur ?"
                        description={`${u.email} devra se reconnecter.`}
                        confirmLabel="Déconnecter"
                        onConfirm={() => disconnect(u.email)}
                      />
                      <ConfirmAction
                        destructive={!u.blocked}
                        trigger={<Button variant="ghost" size="icon-sm" aria-label={u.blocked ? `Débloquer ${u.email}` : `Bloquer ${u.email}`}>{u.blocked ? <ShieldCheck /> : <ShieldBan />}</Button>}
                        title={u.blocked ? "Débloquer cet utilisateur ?" : "Bloquer cet utilisateur ?"}
                        description={u.blocked ? `${u.email} retrouvera l'accès à la plateforme.` : `${u.email} n'aura plus accès à la plateforme.`}
                        confirmLabel={u.blocked ? "Débloquer" : "Bloquer"}
                        onConfirm={() => toggleBlock(u.email, u.blocked)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
