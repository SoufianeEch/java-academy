"use client";

import { useMemo, useState } from "react";
import { Bug, Clock, Cpu, HardDrive, HeartPulse, MemoryStick, Network, Server } from "lucide-react";
import { DataTable, type Column } from "@/blocks/data-table";
import { DetailField, DetailFields, DetailSheet } from "@/blocks/detail-sheet";
import { Columns, Stack } from "@/blocks/layout";
import { Panel } from "@/blocks/panel";
import { Row, RowList } from "@/blocks/row-list";
import { StatCard, StatGrid } from "@/blocks/stat-card";
import { EmptyState, ErrorState, LoadingBlock } from "@/blocks/states";
import { StatusBadge } from "@/blocks/status-badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fmtDateTime, fmtDuration, fmtNumber, fmtPct } from "@/core/format";
import { SEVERITY_LABELS, SEVERITY_TONE } from "@/core/labels";
import { useApi } from "@/core/use-api";
import type { HealthMatrix, RouteHealth, ServerError, ServerReport } from "./types";
import "./health.css";

const WINDOWS = { "1": "1 heure", "24": "24 heures", "168": "7 jours" };
const LEVELS = { all: "Tous niveaux", crash: "Crash", "5xx": "5xx", error: "Erreur", warn: "Avertissement" };
const SLOW_MS = 800;

export default function HealthScreen() {
  const [hours, setHours] = useState("24");
  const hm = useApi<HealthMatrix>(`admin/health-matrix?hours=${hours}`, { refreshMs: 30000 });
  const rep = useApi<ServerReport>("admin/server-report", { refreshMs: 15000 });
  const [level, setLevel] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const errors = useMemo(() => (rep.data?.errors ?? []).filter((e) => level === "all" || e.level === level), [rep.data, level]);

  if (hm.loading || rep.loading) return <LoadingBlock rows={6} />;
  if (hm.error || !hm.data) return <ErrorState message={hm.error?.message ?? "Matrice indisponible."} onRetry={hm.refresh} />;
  if (rep.error || !rep.data) return <ErrorState message={rep.error?.message ?? "Rapport indisponible."} onRetry={rep.refresh} />;

  const { routes } = hm.data;
  const { process: p, host, storageKb } = rep.data;
  const total = routes.reduce((s, r) => s + r.requests, 0);
  const err5xx = routes.reduce((s, r) => s + r.err5xx, 0);
  const worstP95 = Math.max(0, ...routes.map((r) => r.p95Ms));
  const open = rep.data.errors.find((e) => e.id === openId);
  const latency = (ms: number) => <span className={ms >= SLOW_MS ? "health-latency health-latency--slow" : "health-latency"}>{fmtNumber(ms)} ms</span>;

  const routeCols: Column<RouteHealth>[] = [
    { id: "route", header: "Point d'accès", grow: true, sortValue: (r) => r.route, cell: (r) => r.route },
    { id: "req", header: "Requêtes", numeric: true, sortValue: (r) => r.requests, cell: (r) => fmtNumber(r.requests) },
    { id: "e4", header: "4xx", numeric: true, sortValue: (r) => r.err4xx, hideBelow: "lg", muted: true, cell: (r) => fmtNumber(r.err4xx) },
    { id: "e5", header: "5xx", sortValue: (r) => r.errorRate5xx, cell: (r) => <StatusBadge tone={r.errorRate5xx >= 5 ? "bad" : r.errorRate5xx > 0 ? "warn" : "ok"}>{fmtPct(r.errorRate5xx)}</StatusBadge> },
    { id: "p50", header: "p50", numeric: true, sortValue: (r) => r.p50Ms, hideBelow: "md", cell: (r) => latency(r.p50Ms) },
    { id: "p95", header: "p95", numeric: true, sortValue: (r) => r.p95Ms, cell: (r) => latency(r.p95Ms) },
    { id: "p99", header: "p99", numeric: true, sortValue: (r) => r.p99Ms, hideBelow: "xl", cell: (r) => latency(r.p99Ms) },
  ];
  const errorCols: Column<ServerError>[] = [
    { id: "ts", header: "Date", sortValue: (e) => Date.parse(e.ts), nowrap: true, muted: true, cell: (e) => fmtDateTime(e.ts) },
    { id: "level", header: "Niveau", sortValue: (e) => e.level, cell: (e) => <StatusBadge tone={SEVERITY_TONE[e.level] ?? "neutral"}>{SEVERITY_LABELS[e.level] ?? e.level}</StatusBadge> },
    { id: "message", header: "Message", grow: true, cell: (e) => e.message },
    { id: "source", header: "Source", hideBelow: "lg", muted: true, cell: (e) => e.source },
  ];

  return (
    <Stack className="health-screen">
      <StatGrid label="Santé du serveur">
        <StatCard icon={Clock} label="Disponibilité" value={fmtDuration(p.uptimeSec)} tone={rep.data.power.online ? "ok" : "bad"} hint={rep.data.power.online ? "en ligne" : "hors ligne"} />
        <StatCard icon={Network} label="Requêtes" value={total} hint={`sur ${WINDOWS[hours as keyof typeof WINDOWS]}`} />
        <StatCard icon={Bug} label="Erreurs 5xx" value={fmtPct(total ? (err5xx / total) * 100 : 0)} tone={err5xx ? "warn" : "ok"} hint={`${fmtNumber(err5xx)} réponses`} />
        <StatCard icon={HeartPulse} label="Pire p95" value={`${fmtNumber(worstP95)} ms`} tone={worstP95 >= SLOW_MS ? "warn" : undefined} />
        <StatCard icon={MemoryStick} label="Mémoire hôte" value={`${host.usedMemPct} %`} tone={host.usedMemPct > 85 ? "bad" : undefined} hint={`${fmtNumber(host.totalMemMb - host.freeMemMb)} / ${fmtNumber(host.totalMemMb)} Mo`} />
      </StatGrid>

      <Panel icon={Network} title="Points d'accès" description="Volume, erreurs et latences (p50 / p95 / p99)" actions={
        <Select value={hours} onValueChange={(v) => setHours(String(v))} items={WINDOWS}>
          <SelectTrigger size="sm" className="health-window" aria-label="Fenêtre"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(WINDOWS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
        </Select>
      }>
        {routes.length ? <DataTable label="Points d'accès" rows={routes} columns={routeCols} rowKey={(r) => r.route} initialSort={{ id: "req", dir: "desc" }} pageSize={10} /> : <EmptyState title="Aucune requête" hint="Aucun trafic API sur cette fenêtre." />}
      </Panel>

      <Columns layout="main-side">
        <Panel icon={Bug} title="Journal des erreurs" description={`${fmtNumber(rep.data.errors.length)} entrée(s)`} actions={
          <Select value={level} onValueChange={(v) => setLevel(String(v))} items={LEVELS}>
            <SelectTrigger size="sm" className="health-window" aria-label="Niveau"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(LEVELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
          </Select>
        }>
          {errors.length ? <DataTable label="Erreurs" rows={errors} columns={errorCols} rowKey={(e) => e.id} initialSort={{ id: "ts", dir: "desc" }} onRowClick={(e) => setOpenId(e.id)} pageSize={10} />
            : <EmptyState title="Aucune erreur" hint="Les crashs, réponses 5xx et erreurs serveur apparaîtront ici." />}
        </Panel>
        <Stack>
          <Panel icon={Cpu} title="Processus">
            <div className="health-meters">
              <Meter label="Mémoire résidente" value={p.rssMb} max={host.totalMemMb} unit="Mo" />
              <Meter label="Tas utilisé" value={p.heapUsedMb} max={p.heapTotalMb} unit="Mo" />
            </div>
            <RowList label="Processus">
              <Row label="Node" muted strong>{p.nodeVersion}</Row>
              <Row label="Processeurs" muted strong>{host.cpus} · charge {host.loadAvg.map((n) => n.toFixed(2)).join(" / ")}</Row>
            </RowList>
          </Panel>
          <Panel icon={HardDrive} title="Stockage">
            <RowList label="Fichiers de données">
              {Object.entries(storageKb).map(([k, kb]) => <Row key={k} label={k} muted strong>{kb >= 1024 ? `${(kb / 1024).toFixed(1)} Mo` : `${kb.toFixed(1)} Ko`}</Row>)}
            </RowList>
          </Panel>
        </Stack>
      </Columns>

      <DetailSheet open={!!open} onOpenChange={(o) => !o && setOpenId(null)} title={open ? `${SEVERITY_LABELS[open.level] ?? open.level} · ${open.source}` : ""} description={open ? fmtDateTime(open.ts) : undefined}>
        {open ? (
          <>
            <p className="detail-sheet__quote">{open.message}</p>
            <DetailFields><DetailField label="Source">{open.source}</DetailField><DetailField label="Identifiant"><span className="code-value">{open.id}</span></DetailField></DetailFields>
            {open.stack ? <><h3 className="detail-sheet__section-title"><Server className="panel__icon" aria-hidden /> Pile d'appels</h3><pre className="health-stack">{open.stack}</pre></> : null}
          </>
        ) : null}
      </DetailSheet>
    </Stack>
  );
}

function Meter({ label, value, max, unit }: { label: string; value: number; max: number; unit: string }) {
  return (
    <div className="health-meter">
      <div className="health-meter__head"><span className="health-meter__label">{label}</span><span className="health-meter__value">{fmtNumber(value)} {unit}</span></div>
      <Progress value={max ? Math.min(100, (value / max) * 100) : 0} aria-label={label} />
    </div>
  );
}
