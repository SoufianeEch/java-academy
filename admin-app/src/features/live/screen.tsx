"use client";

import Link from "next/link";
import { FileText, Globe2, Radio, UserRound } from "lucide-react";
import { DataTable, type Column } from "@/blocks/data-table";
import { Columns, Stack } from "@/blocks/layout";
import { Panel } from "@/blocks/panel";
import { RankedBars } from "@/blocks/row-list";
import { StatCard, StatGrid } from "@/blocks/stat-card";
import { EmptyState, ErrorState, LoadingBlock } from "@/blocks/states";
import { StatusBadge } from "@/blocks/status-badge";
import type { LiveUser, Overview } from "@/core/api-types";
import { fmtDuration, fmtNumber } from "@/core/format";
import { PAGE_LABELS } from "@/core/labels";
import { useApi } from "@/core/use-api";
import "./live.css";

const IDLE_AFTER_SEC = 60;

export default function LiveScreen() {
  const { data, error, loading, refresh } = useApi<Overview>("admin/overview", { refreshMs: 10000 });
  if (loading) return <LoadingBlock rows={5} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Présence indisponible."} onRetry={refresh} />;
  const live = data.live;
  const verified = live.users.filter((u) => u.email).length;

  const columns: Column<LiveUser>[] = [
    { id: "who", header: "Visiteur", grow: true, sortValue: (u) => u.email || u.ipHash, cell: (u) => (
      <span className="live-identity">
        <span className={u.idleSec > IDLE_AFTER_SEC ? "live-identity__dot live-identity__dot--idle" : "live-identity__dot"} aria-label={u.idleSec > IDLE_AFTER_SEC ? "inactif" : "actif"} />
        {u.email ? <Link href={`/users?q=${encodeURIComponent(u.email)}`} className="live-identity__name">{u.email}</Link> : <span className="live-identity__name">Invité</span>}
        {!u.email ? <span className="live-identity__hash">{u.ipHash}</span> : null}
        {u.ipLabel ? <StatusBadge tone="info">{u.ipLabel}</StatusBadge> : null}
      </span>
    ) },
    { id: "page", header: "Page", sortValue: (u) => u.page, nowrap: true, cell: (u) => PAGE_LABELS[u.page] ?? (u.page || "–") },
    { id: "where", header: "Lieu", hideBelow: "lg", muted: true, nowrap: true, cell: (u) => [u.city, u.country].filter(Boolean).join(", ") || "–" },
    { id: "session", header: "Session", numeric: true, sortValue: (u) => u.sessionSec, hideBelow: "md", cell: (u) => fmtDuration(u.sessionSec) },
    { id: "idle", header: "Inactif", numeric: true, sortValue: (u) => u.idleSec, muted: true, cell: (u) => fmtDuration(u.idleSec) },
    { id: "visits", header: "Visites", numeric: true, sortValue: (u) => u.visitCount, hideBelow: "xl", cell: (u) => fmtNumber(u.visitCount) },
  ];

  return (
    <Stack className="live-screen">
      <StatGrid label="Présence">
        <StatCard icon={Radio} label="En ligne maintenant" value={live.activeUsers} hint={`activité des ${live.windowSec / 60} dernières minutes`} />
        <StatCard icon={UserRound} label="Comptes vérifiés" value={verified} hint={`${fmtNumber(live.activeUsers - verified)} invités`} />
        <StatCard icon={FileText} label="Pages actives" value={Object.keys(live.byPage).length} />
        <StatCard icon={Globe2} label="Pays" value={live.byCountry.length} />
      </StatGrid>
      <Columns layout="main-side">
        <Panel icon={Radio} title="Visiteurs en ligne" description="Actualisé toutes les 10 secondes">
          {live.users.length ? <DataTable label="Visiteurs en ligne" rows={live.users} columns={columns} rowKey={(u) => u.visitorHash} initialSort={{ id: "idle", dir: "asc" }} /> : <EmptyState title="Personne en ligne" hint="Les visiteurs actifs des dernières minutes apparaissent ici." />}
        </Panel>
        <Stack>
          <Panel icon={FileText} title="Par page">
            <RankedBars label="Par page" items={Object.entries(live.byPage).sort((a, b) => b[1] - a[1]).map(([p, n]) => ({ key: p, label: PAGE_LABELS[p] ?? p, value: n }))} />
          </Panel>
          <Panel icon={Globe2} title="Par pays">
            <RankedBars label="Par pays" items={live.byCountry.map((c) => ({ key: c.countryCode, label: c.country, value: c.count }))} />
          </Panel>
        </Stack>
      </Columns>
    </Stack>
  );
}
