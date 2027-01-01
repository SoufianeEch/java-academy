"use client";

import { useMemo, useState } from "react";
import { Activity, Download, ShieldBan, ShieldCheck, Unplug } from "lucide-react";
import { ConfirmAction } from "@/blocks/confirm-action";
import { DataTable, type Column } from "@/blocks/data-table";
import { DetailActions, DetailField, DetailFields, DetailSheet } from "@/blocks/detail-sheet";
import { Toolbar } from "@/blocks/layout";
import { SearchField } from "@/blocks/search-field";
import { EmptyState, ErrorState, LoadingBlock } from "@/blocks/states";
import { StatusBadge } from "@/blocks/status-badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/core/api";
import { downloadCsv } from "@/core/csv";
import { inDateSpan, useFilters } from "@/core/filters";
import { fmtDateTime, fmtNumber, fmtRelative } from "@/core/format";
import { act } from "@/core/notify";
import { useApi } from "@/core/use-api";
import { useUrlState } from "@/core/url-state";
import { UserActivityTimeline } from "./activity";
import type { UserRow, UsersResponse } from "./types";

const TYPES = { all: "Tous les types", verified: "Vérifiés", guest: "Invités", blocked: "Bloqués", flagged: "Signalés" };

/** Accounts tab: filterable table (period = last seen), drawer with details, actions and activity timeline. */
export function Accounts() {
  const { dates } = useFilters();
  const { data, error, loading, refresh } = useApi<UsersResponse>("admin/users", { refreshMs: 30000 });
  const [query, setQuery] = useUrlState("q", "", 250);
  const [type, setType] = useUrlState("type", "all");
  const [openEmail, setOpenEmail] = useState<string | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.users ?? []).filter((u) => {
      if (!inDateSpan(u.lastSeen, dates)) return false;
      if (type === "blocked" && !u.blocked) return false;
      if (type === "flagged" && !(u.sharedIp || u.ipChanged)) return false;
      if ((type === "verified" || type === "guest") && u.type !== type) return false;
      return !q || u.email.toLowerCase().includes(q);
    });
  }, [data, query, type, dates]);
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
  const exportCsv = () => downloadCsv(`utilisateurs-${new Date().toISOString().slice(0, 10)}.csv`,
    ["E-mail", "Type", "Première visite", "Dernière visite", "Visites", "Avis", "Bloqué"],
    rows.map((u) => [u.email, u.type, u.firstSeen, u.lastSeen, u.visitCount, u.reviewCount, u.blocked ? "oui" : "non"]));

  const columns: Column<UserRow>[] = [
    { id: "email", header: "Utilisateur", grow: true, sortValue: (u) => u.email, cell: (u) => (
      <span className="users-identity"><span className="users-identity__email">{u.email}</span>{u.blocked ? <StatusBadge tone="bad">Bloqué</StatusBadge> : null}</span>
    ) },
    { id: "type", header: "Type", sortValue: (u) => u.type, hideBelow: "md", cell: (u) => <StatusBadge tone={u.type === "verified" ? "ok" : "neutral"}>{u.type === "verified" ? "vérifié" : "invité"}</StatusBadge> },
    { id: "lastSeen", header: "Vu", sortValue: (u) => Date.parse(u.lastSeen), hideBelow: "lg", nowrap: true, muted: true, cell: (u) => fmtRelative(u.lastSeen) },
    { id: "visits", header: "Visites", numeric: true, sortValue: (u) => u.visitCount, hideBelow: "xl", cell: (u) => fmtNumber(u.visitCount) },
    { id: "reviews", header: "Avis", numeric: true, sortValue: (u) => u.reviewCount, hideBelow: "xl", cell: (u) => fmtNumber(u.reviewCount) },
    { id: "signals", header: "Signaux", nowrap: true, cell: (u) => (
      <span className="users-signals">
        {u.sharedIp ? <StatusBadge tone="warn">IP partagée</StatusBadge> : null}
        {u.ipChanged ? <StatusBadge tone="warn">IP changée</StatusBadge> : null}
        {!u.sharedIp && !u.ipChanged ? <span className="users-signals__none">–</span> : null}
      </span>
    ) },
  ];

  return (
    <div className="stack">
      <Toolbar summary={<><span className="toolbar__count">{fmtNumber(rows.length)} sur {fmtNumber(data.count)}</span><Button variant="outline" size="sm" onClick={exportCsv} disabled={!rows.length}><Download data-icon="inline-start" /> CSV</Button></>}>
        <SearchField placeholder="Rechercher un e-mail" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Select value={type} onValueChange={(v) => setType(String(v))} items={TYPES}>
          <SelectTrigger className="users-type" aria-label="Filtrer par type"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(TYPES).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
        </Select>
      </Toolbar>

      {rows.length === 0 ? <EmptyState title="Aucun utilisateur" hint="Aucun compte actif ne correspond à ces filtres et à cette période." />
        : <DataTable label="Utilisateurs" rows={rows} columns={columns} rowKey={(u) => u.email} initialSort={{ id: "lastSeen", dir: "desc" }} onRowClick={(u) => setOpenEmail(u.email)} />}

      <DetailSheet
        open={!!open}
        onOpenChange={(o) => !o && setOpenEmail(null)}
        title={open?.email ?? ""}
        description={open ? (open.type === "verified" ? "Compte vérifié" : "Invité") : undefined}
        footer={open ? (
          <DetailActions>
            <ConfirmAction destructive={false} trigger={<Button variant="outline" size="sm"><Unplug data-icon="inline-start" /> Déconnecter</Button>}
              title="Déconnecter cet utilisateur ?" description={`${open.email} devra se reconnecter.`} confirmLabel="Déconnecter" onConfirm={() => disconnect(open.email)} />
            <ConfirmAction destructive={!open.blocked}
              trigger={<Button variant={open.blocked ? "outline" : "destructive"} size="sm">{open.blocked ? <ShieldCheck data-icon="inline-start" /> : <ShieldBan data-icon="inline-start" />}{open.blocked ? "Débloquer" : "Bloquer"}</Button>}
              title={open.blocked ? "Débloquer cet utilisateur ?" : "Bloquer cet utilisateur ?"}
              description={open.blocked ? `${open.email} retrouvera l'accès.` : `${open.email} n'aura plus accès à la plateforme.`}
              confirmLabel={open.blocked ? "Débloquer" : "Bloquer"} onConfirm={() => toggleBlock(open.email, open.blocked)} />
          </DetailActions>
        ) : null}
      >
        {open ? (
          <>
            <DetailFields>
              <DetailField label="Première visite">{fmtDateTime(open.firstSeen)}</DetailField>
              <DetailField label="Dernière visite">{fmtDateTime(open.lastSeen)} ({fmtRelative(open.lastSeen)})</DetailField>
              <DetailField label="Visites">{fmtNumber(open.visitCount)} · {fmtNumber(open.requestCount)} requêtes</DetailField>
              <DetailField label="Avis publiés">{fmtNumber(open.reviewCount)}</DetailField>
              <DetailField label="Adresses IP">{fmtNumber(open.ipCount)}{open.ipLabel ? ` · ${open.ipLabel}` : ""}</DetailField>
              <DetailField label="Dernière IP"><span className="code-value">{open.lastIpHash}</span></DetailField>
            </DetailFields>
            <h3 className="detail-sheet__section-title panel__title"><Activity className="panel__icon" aria-hidden /> Activité récente</h3>
            <UserActivityTimeline email={open.email} />
          </>
        ) : null}
      </DetailSheet>
    </div>
  );
}
