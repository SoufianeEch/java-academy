"use client";

import { useMemo, useState } from "react";
import { Download, ShieldBan, ShieldCheck, Unplug } from "lucide-react";
import { ConfirmAction } from "@/components/console/confirm-action";
import { DataTable, type Column } from "@/components/console/data-table";
import { DetailSheet, Field } from "@/components/console/detail-sheet";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/console/states";
import { StatusBadge } from "@/components/console/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BlockedTab } from "./blocked-tab";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/core/api";
import { downloadCsv } from "@/core/csv";
import { fmtDateTime, fmtNumber, fmtRelative } from "@/core/format";
import { act } from "@/core/notify";
import { useApi } from "@/core/use-api";
import { useUrlState } from "@/core/url-state";
import type { UserRow, UsersResponse } from "./types";

const typeItems = { all: "Tous les types", verified: "Vérifiés", guest: "Invités", blocked: "Bloqués", flagged: "Signalés" };

export default function UsersScreen() {
  const [tab, setTab] = useUrlState("tab", "accounts");
  return (
    <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
      <TabsList>
        <TabsTrigger value="accounts">Comptes</TabsTrigger>
        <TabsTrigger value="blocked">Blocages</TabsTrigger>
      </TabsList>
      <TabsContent value="accounts" className="mt-3"><Accounts /></TabsContent>
      <TabsContent value="blocked" className="mt-3"><BlockedTab /></TabsContent>
    </Tabs>
  );
}

function Accounts() {
  const { data, error, loading, refresh } = useApi<UsersResponse>("admin/users", { refreshMs: 30000 });
  const [query, setQuery] = useUrlState("q", "", 250);
  const [type, setType] = useUrlState("type", "all");
  const [openEmail, setOpenEmail] = useState<string | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.users ?? []).filter((u) => {
      if (type === "blocked" && !u.blocked) return false;
      if (type === "flagged" && !(u.sharedIp || u.ipChanged)) return false;
      if ((type === "verified" || type === "guest") && u.type !== type) return false;
      return !q || u.email.toLowerCase().includes(q);
    });
  }, [data, query, type]);
  const open = data?.users.find((u) => u.email === openEmail);

  if (loading) return <LoadingBlock rows={6} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Utilisateurs indisponibles."} onRetry={refresh} />;

  const toggleBlock = async (email: string, blocked: boolean) => {
    const done = blocked
      ? await act(() => api.post("admin/unblock", { type: "email", value: email }), `${email} débloqué`)
      : await act(() => api.post("admin/block", { type: "email", value: email, reason: "Modération" }), `${email} bloqué`);
    if (done) void refresh();
  };
  const disconnect = async (email: string) => void (await act(() => api.post("admin/disconnect", { email }), `${email} déconnecté`));
  const exportCsv = () =>
    downloadCsv(`utilisateurs-${new Date().toISOString().slice(0, 10)}.csv`, ["E-mail", "Type", "Première visite", "Dernière visite", "Visites", "Avis", "Bloqué"],
      rows.map((u) => [u.email, u.type, u.firstSeen, u.lastSeen, u.visitCount, u.reviewCount, u.blocked ? "oui" : "non"]));

  const columns: Column<UserRow>[] = [
    { id: "email", header: "Utilisateur", sortValue: (u) => u.email, className: "max-w-0 w-full", cell: (u) => (
      <div className="flex items-center gap-2"><span className="truncate font-medium">{u.email}</span>{u.blocked ? <StatusBadge tone="bad" className="shrink-0">Bloqué</StatusBadge> : null}</div>
    ) },
    { id: "type", header: "Type", sortValue: (u) => u.type, className: "hidden @2xl/main:table-cell", cell: (u) => <StatusBadge tone={u.type === "verified" ? "ok" : "neutral"}>{u.type === "verified" ? "vérifié" : "invité"}</StatusBadge> },
    { id: "lastSeen", header: "Vu", sortValue: (u) => Date.parse(u.lastSeen), className: "hidden whitespace-nowrap text-muted-foreground @3xl/main:table-cell", cell: (u) => fmtRelative(u.lastSeen) },
    { id: "visits", header: "Visites", align: "right", sortValue: (u) => u.visitCount, className: "hidden @4xl/main:table-cell", cell: (u) => fmtNumber(u.visitCount) },
    { id: "reviews", header: "Avis", align: "right", sortValue: (u) => u.reviewCount, className: "hidden @4xl/main:table-cell", cell: (u) => fmtNumber(u.reviewCount) },
    { id: "signals", header: "Signaux", className: "whitespace-nowrap", cell: (u) => (
      <div className="flex gap-1">
        {u.sharedIp ? <StatusBadge tone="warn">IP partagée</StatusBadge> : null}
        {u.ipChanged ? <StatusBadge tone="warn">IP changée</StatusBadge> : null}
        {!u.sharedIp && !u.ipChanged ? <span className="text-muted-foreground">–</span> : null}
      </div>
    ) },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input className="w-full @xl/main:w-72" placeholder="Rechercher un e-mail" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Select value={type} onValueChange={(v) => setType(String(v))} items={typeItems}>
          <SelectTrigger className="w-40" aria-label="Filtrer par type"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(typeItems).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
        </Select>
        <div className="ml-auto flex items-center gap-3 text-sm text-muted-foreground">
          <span className="tabular">{fmtNumber(rows.length)} sur {fmtNumber(data.count)}</span>
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={!rows.length}><Download data-icon="inline-start" /> CSV</Button>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="Aucun utilisateur" hint="Aucun compte ne correspond à ces filtres." />
      ) : (
        <DataTable label="Utilisateurs" rows={rows} columns={columns} rowKey={(u) => u.email} initialSort={{ id: "lastSeen", dir: "desc" }} onRowClick={(u) => setOpenEmail(u.email)} />
      )}

      <DetailSheet
        open={!!open}
        onOpenChange={(o) => !o && setOpenEmail(null)}
        title={open?.email ?? ""}
        description={open ? (open.type === "verified" ? "Compte vérifié" : "Invité") : undefined}
        footer={open ? (
          <div className="flex w-full justify-between gap-2">
            <ConfirmAction
              destructive={false}
              trigger={<Button variant="outline" size="sm"><Unplug data-icon="inline-start" /> Déconnecter</Button>}
              title="Déconnecter cet utilisateur ?"
              description={`${open.email} devra se reconnecter.`}
              confirmLabel="Déconnecter"
              onConfirm={() => disconnect(open.email)}
            />
            <ConfirmAction
              destructive={!open.blocked}
              trigger={<Button variant={open.blocked ? "outline" : "destructive"} size="sm">{open.blocked ? <ShieldCheck data-icon="inline-start" /> : <ShieldBan data-icon="inline-start" />}{open.blocked ? "Débloquer" : "Bloquer"}</Button>}
              title={open.blocked ? "Débloquer cet utilisateur ?" : "Bloquer cet utilisateur ?"}
              description={open.blocked ? `${open.email} retrouvera l'accès.` : `${open.email} n'aura plus accès à la plateforme.`}
              confirmLabel={open.blocked ? "Débloquer" : "Bloquer"}
              onConfirm={() => toggleBlock(open.email, open.blocked)}
            />
          </div>
        ) : null}
      >
        {open ? (
          <dl className="space-y-2">
            <Field label="Première visite">{fmtDateTime(open.firstSeen)}</Field>
            <Field label="Dernière visite">{fmtDateTime(open.lastSeen)} <span className="text-muted-foreground">({fmtRelative(open.lastSeen)})</span></Field>
            <Field label="Visites">{fmtNumber(open.visitCount)}</Field>
            <Field label="Requêtes">{fmtNumber(open.requestCount)}</Field>
            <Field label="Avis publiés">{fmtNumber(open.reviewCount)}</Field>
            <Field label="Adresses IP">{fmtNumber(open.ipCount)}{open.ipLabel ? ` · ${open.ipLabel}` : ""}</Field>
            <Field label="Dernière IP"><span className="font-mono text-xs">{open.lastIpHash}</span></Field>
            <Field label="Signaux">
              <span className="flex flex-wrap gap-1">
                {open.blocked ? <StatusBadge tone="bad">Bloqué</StatusBadge> : null}
                {open.sharedIp ? <StatusBadge tone="warn">IP partagée ({open.sharedIpAccounts} comptes)</StatusBadge> : null}
                {open.ipChanged ? <StatusBadge tone="warn">IP changée</StatusBadge> : null}
                {!open.blocked && !open.sharedIp && !open.ipChanged ? "Aucun" : null}
              </span>
            </Field>
          </dl>
        ) : null}
      </DetailSheet>
    </div>
  );
}
