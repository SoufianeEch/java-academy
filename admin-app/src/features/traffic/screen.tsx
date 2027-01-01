"use client";

import { useMemo, useState } from "react";
import { Activity, ArrowLeftRight, CircleAlert, Eye, Globe2, ListTree, MapPin, Route, Users } from "lucide-react";
import { DataTable, type Column } from "@/blocks/data-table";
import { Columns, Stack } from "@/blocks/layout";
import { Panel } from "@/blocks/panel";
import { RankedBars } from "@/blocks/row-list";
import { StatCard, StatGrid } from "@/blocks/stat-card";
import { EmptyState, ErrorState, LoadingBlock } from "@/blocks/states";
import { StatusBadge } from "@/blocks/status-badge";
import { TimeSeries } from "@/blocks/time-series";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Analytics, RecentRequest, Traffic } from "@/core/api-types";
import { describeSpan, useFilters, withFilters } from "@/core/filters";
import { fmtDateTime, fmtNumber, fmtPct } from "@/core/format";
import { GRANULARITY_LABELS } from "@/core/labels";
import { useApi } from "@/core/use-api";
import "./traffic.css";

const SERIES = [
  { key: "count", label: "Requêtes", color: "var(--chart-1)" },
  { key: "visitors", label: "Visiteurs", color: "var(--chart-2)" },
];
const FILTER_KEYS = ["date", "country", "page", "userType"] as const;
const METHODS = { all: "Toutes méthodes", GET: "GET", POST: "POST", PATCH: "PATCH", DELETE: "DELETE" };
const STATUSES = { all: "Tous statuts", "2": "2xx succès", "3": "3xx redirection", "4": "4xx client", "5": "5xx serveur" };
const statusTone = (s: number) => (s >= 500 ? "bad" : s >= 400 ? "warn" : "ok");

export default function TrafficScreen() {
  const { filters, dates } = useFilters();
  const an = useApi<Analytics>(withFilters("admin/analytics", filters, dates, [...FILTER_KEYS]), { refreshMs: 30000 });
  const tr = useApi<Traffic>(withFilters("admin/traffic", filters, dates, [...FILTER_KEYS]), { refreshMs: 30000 });
  const [method, setMethod] = useState("all");
  const [status, setStatus] = useState("all");

  const recent = useMemo(() => (tr.data?.recent ?? []).filter((r) =>
    (method === "all" || r.method === method) && (status === "all" || String(r.status).startsWith(status))), [tr.data, method, status]);

  if (an.loading || tr.loading) return <LoadingBlock rows={6} />;
  if (an.error || !an.data) return <ErrorState message={an.error?.message ?? "Statistiques indisponibles."} onRetry={an.refresh} />;
  if (tr.error || !tr.data) return <ErrorState message={tr.error?.message ?? "Trafic indisponible."} onRetry={tr.refresh} />;

  const { visitors, traffic, series, granularity, geo } = an.data;
  const failures = traffic.byStatus["4xx"] + traffic.byStatus["5xx"];
  const failureRate = traffic.totalRequests ? (failures / traffic.totalRequests) * 100 : 0;
  const span = describeSpan(filters, dates);

  const columns: Column<RecentRequest>[] = [
    { id: "ts", header: "Heure", sortValue: (r) => Date.parse(r.ts), nowrap: true, muted: true, cell: (r) => fmtDateTime(r.ts) },
    { id: "path", header: "Requête", grow: true, cell: (r) => <><span className="traffic-request__method">{r.method}</span> {r.path}</> },
    { id: "status", header: "Statut", sortValue: (r) => r.status, cell: (r) => <StatusBadge tone={statusTone(r.status)}>{r.status}</StatusBadge> },
    { id: "who", header: "Visiteur", hideBelow: "xl", muted: true, cell: (r) => r.email || (r.userType === "verified" ? "vérifié" : "invité") },
    { id: "where", header: "Lieu", hideBelow: "2xl", muted: true, nowrap: true, cell: (r) => [r.city, r.country].filter(Boolean).join(", ") || "–" },
    { id: "ms", header: "Durée", numeric: true, sortValue: (r) => r.ms, muted: true, cell: (r) => `${r.ms} ms` },
  ];

  return (
    <Stack className="traffic-screen">
      <StatGrid label="Indicateurs de trafic">
        <StatCard icon={Users} label="Visiteurs uniques" value={visitors.uniqueVisitors} hint={`${fmtNumber(visitors.allTimeUniqueVisitors)} depuis le début`} />
        <StatCard icon={Eye} label="Pages vues" value={visitors.pageviews} hint={`${fmtNumber(visitors.allTimePageviews)} depuis le début`} />
        <StatCard icon={ArrowLeftRight} label="Requêtes" value={traffic.totalRequests} hint={span} />
        <StatCard icon={CircleAlert} label="Taux d'erreur" value={fmtPct(failureRate)} tone={failureRate > 5 ? "bad" : undefined} hint={`${fmtNumber(failures)} réponses 4xx/5xx`} />
      </StatGrid>

      <Panel icon={Activity} title="Évolution" description={`${span} · ${GRANULARITY_LABELS[granularity]}`}>
        <TimeSeries label="Requêtes et visiteurs" data={series} series={SERIES} size="lg" />
      </Panel>

      <Columns layout="three">
        <Panel icon={CircleAlert} title="Statuts HTTP">
          <RankedBars label="Statuts" format={fmtNumber} items={(Object.keys(traffic.byStatus) as (keyof typeof traffic.byStatus)[]).map((k) => ({ key: k, label: k, value: traffic.byStatus[k] }))} />
        </Panel>
        <Panel icon={Route} title="Routes">
          <RankedBars label="Routes" format={fmtNumber} items={Object.entries(traffic.byRoute).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([r, n]) => ({ key: r, label: r, value: n }))} />
        </Panel>
        <Panel icon={Globe2} title="Pays">
          <RankedBars label="Pays" format={fmtNumber} items={geo.countries.slice(0, 8).map((c) => ({ key: c.countryCode, label: c.country, value: c.visitors, hint: `${fmtNumber(c.requests)} req.` }))} />
        </Panel>
      </Columns>

      <Columns layout="main-side">
        <Panel icon={ListTree} title="Dernières requêtes" description="Les 200 plus récentes de la période" actions={
          <div className="traffic-filters">
            <Select value={method} onValueChange={(v) => setMethod(String(v))} items={METHODS}>
              <SelectTrigger size="sm" className="traffic-filters__select" aria-label="Méthode"><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(METHODS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={status} onValueChange={(v) => setStatus(String(v))} items={STATUSES}>
              <SelectTrigger size="sm" className="traffic-filters__select" aria-label="Statut"><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(STATUSES).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        }>
          {recent.length ? <DataTable label="Dernières requêtes" rows={recent} columns={columns} rowKey={(r) => `${r.ts}-${r.path}-${r.ipHash}`} initialSort={{ id: "ts", dir: "desc" }} pageSize={10} /> : <EmptyState title="Aucune requête" hint="Aucune requête ne correspond à ces filtres." />}
        </Panel>
        <Panel as="aside" icon={MapPin} title="Villes">
          <RankedBars label="Villes" format={fmtNumber} items={geo.cities.slice(0, 10).map((c) => ({ key: `${c.countryCode}-${c.city}`, label: c.city || c.country, value: c.visitors }))} />
        </Panel>
      </Columns>
    </Stack>
  );
}
