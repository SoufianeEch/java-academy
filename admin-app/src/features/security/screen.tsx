"use client";

import { Ban, Fingerprint, KeyRound, ShieldAlert, Timer, TriangleAlert } from "lucide-react";
import { DataTable, type Column } from "@/blocks/data-table";
import { Stack } from "@/blocks/layout";
import { Panel } from "@/blocks/panel";
import { StatCard, StatGrid } from "@/blocks/stat-card";
import { EmptyState, ErrorState, LoadingBlock } from "@/blocks/states";
import { StatusBadge } from "@/blocks/status-badge";
import type { IpTag, Traffic } from "@/core/api-types";
import { describeSpan, useFilters, withFilters } from "@/core/filters";
import { fmtDateTime, fmtNumber, fmtRelative } from "@/core/format";
import { AUTH_EVENTS } from "@/core/labels";
import { useApi } from "@/core/use-api";
import { IpActions } from "./ip-actions";
import type { AuthEvent, IpLabelsResponse, Security, SuspiciousIp } from "./types";
import "./security.css";

type IpRow = IpTag & { ipHash: string; label: string };

export default function SecurityScreen() {
  const { filters, dates } = useFilters();
  const sec = useApi<Security>(withFilters("admin/security", filters, dates, ["date"]), { refreshMs: 30000 });
  const tr = useApi<Traffic>(withFilters("admin/traffic", filters, dates, ["date"]), { refreshMs: 30000 });
  const lb = useApi<IpLabelsResponse>("admin/ip-labels");

  if (sec.loading || tr.loading) return <LoadingBlock rows={6} />;
  if (sec.error || !sec.data) return <ErrorState message={sec.error?.message ?? "Sécurité indisponible."} onRetry={sec.refresh} />;
  if (tr.error || !tr.data) return <ErrorState message={tr.error?.message ?? "Trafic indisponible."} onRetry={tr.refresh} />;

  // Labels come from their own endpoint (traffic.ipLabels only covers the IPs of that response).
  const labels: Record<string, string> = { ...(tr.data.ipLabels ?? {}), ...Object.fromEntries((lb.data?.labels ?? []).map((l) => [l.ipHash, l.label])) };
  const ipRows: IpRow[] = Object.entries(tr.data.ipTags ?? {}).map(([ipHash, t]) => ({ ipHash, label: labels[ipHash] ?? "", ...t }));
  // Older API deploys omit some fields: default every list so the screen never crashes.
  const suspicious = sec.data.suspiciousIps ?? [];
  const recentAuth = sec.data.recent ?? [];
  const span = describeSpan(filters, dates);
  const ip = (hash: string) => (
    <span className="security-ip">
      <span className="security-ip__hash">{hash}</span>
      {labels[hash] ? <StatusBadge tone="info">{labels[hash]}</StatusBadge> : null}
    </span>
  );

  const suspiciousCols: Column<SuspiciousIp>[] = [
    { id: "ip", header: "Adresse IP", grow: true, cell: (s) => ip(s.ipHash) },
    { id: "hits", header: "Échecs", numeric: true, sortValue: (s) => s.hits, cell: (s) => fmtNumber(s.hits) },
    { id: "events", header: "Événements", hideBelow: "lg", cell: (s) => <span className="security-events">{s.events.map((e) => <StatusBadge key={e} tone="warn">{AUTH_EVENTS[e] ?? e}</StatusBadge>)}</span> },
    { id: "last", header: "Dernier", sortValue: (s) => (s.lastSeen ? Date.parse(s.lastSeen) : 0), nowrap: true, muted: true, cell: (s) => fmtRelative(s.lastSeen) },
    { id: "act", header: "", cell: (s) => <IpActions ipHash={s.ipHash} label={labels[s.ipHash]} /> },
  ];
  const ipCols: Column<IpRow>[] = [
    { id: "ip", header: "Adresse IP", grow: true, sortValue: (r) => r.label || r.ipHash, cell: (r) => ip(r.ipHash) },
    { id: "req", header: "Requêtes", numeric: true, sortValue: (r) => r.requests, cell: (r) => fmtNumber(r.requests) },
    { id: "accounts", header: "Comptes", numeric: true, sortValue: (r) => r.accounts, hideBelow: "md", cell: (r) => r.accounts > 1 ? <StatusBadge tone="warn">{r.accounts}</StatusBadge> : fmtNumber(r.accounts) },
    { id: "days", header: "Jours actifs", numeric: true, sortValue: (r) => r.days, hideBelow: "lg", cell: (r) => fmtNumber(r.days) },
    { id: "passages", header: "Passages", numeric: true, sortValue: (r) => r.passages, hideBelow: "xl", cell: (r) => fmtNumber(r.passages) },
    { id: "act", header: "", cell: (r) => <IpActions ipHash={r.ipHash} label={r.label} /> },
  ];
  const eventCols: Column<AuthEvent>[] = [
    { id: "ts", header: "Date", sortValue: (e) => Date.parse(e.ts), nowrap: true, muted: true, cell: (e) => fmtDateTime(e.ts) },
    { id: "event", header: "Événement", sortValue: (e) => e.event, cell: (e) => AUTH_EVENTS[e.event] ?? e.event },
    { id: "who", header: "Compte", grow: true, cell: (e) => e.email || "–" },
    { id: "ip", header: "IP", hideBelow: "lg", cell: (e) => ip(e.ipHash) },
    { id: "ok", header: "Résultat", cell: (e) => <StatusBadge tone={e.ok ? "ok" : "bad"}>{e.ok ? "réussi" : "refusé"}</StatusBadge> },
  ];

  return (
    <Stack className="security-screen">
      <StatGrid label="Indicateurs de sécurité">
        <StatCard icon={TriangleAlert} label="IP suspectes" value={suspicious.length} tone={suspicious.length ? "warn" : "ok"} hint={span} />
        <StatCard icon={KeyRound} label="Codes OTP échoués" value={sec.data.failedOtp ?? 0} tone={(sec.data.failedOtp ?? 0) ? "warn" : undefined} />
        <StatCard icon={Timer} label="Requêtes limitées" value={sec.data.rateLimited ?? 0} />
        <StatCard icon={Ban} label="Tentatives bloquées" value={sec.data.blockedHits ?? 0} />
      </StatGrid>
      <Panel icon={TriangleAlert} title="IP suspectes" description="Au moins 3 échecs de connexion, limitations ou blocages">
        {suspicious.length ? <DataTable label="IP suspectes" rows={suspicious} columns={suspiciousCols} rowKey={(s) => s.ipHash} initialSort={{ id: "hits", dir: "desc" }} pageSize={10} />
          : <EmptyState title="Aucune IP suspecte" hint="Rien d'anormal sur la période." />}
      </Panel>
      <Panel icon={Fingerprint} title="Trafic par adresse IP" description="Empreintes anonymisées ; étiquetez celles que vous reconnaissez">
        {ipRows.length ? <DataTable label="Trafic par IP" rows={ipRows} columns={ipCols} rowKey={(r) => r.ipHash} initialSort={{ id: "req", dir: "desc" }} pageSize={10} /> : <EmptyState title="Aucun trafic" />}
      </Panel>
      <Panel icon={ShieldAlert} title="Connexions et authentification" description="Les 80 événements les plus récents">
        {recentAuth.length ? <DataTable label="Événements d'authentification" rows={recentAuth} columns={eventCols} rowKey={(e) => `${e.ts}-${e.event}-${e.ipHash}`} initialSort={{ id: "ts", dir: "desc" }} pageSize={10} /> : <EmptyState title="Aucun événement" />}
      </Panel>
    </Stack>
  );
}
