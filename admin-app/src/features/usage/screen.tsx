"use client";

import { Activity, BookOpen, Bot, ChartColumn, Cpu, ImageIcon, PanelTop, Puzzle, SearchX, Timer, TriangleAlert, Users, Waypoints, Zap } from "lucide-react";
import { DataTable, type Column } from "@/blocks/data-table";
import { Columns, Stack } from "@/blocks/layout";
import { Panel } from "@/blocks/panel";
import { RankedBars, Row, RowList } from "@/blocks/row-list";
import { StatCard, StatGrid } from "@/blocks/stat-card";
import { EmptyState, ErrorState, LoadingBlock } from "@/blocks/states";
import { StatusBadge } from "@/blocks/status-badge";
import { TimeSeries } from "@/blocks/time-series";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { describeSpan, useFilters, withFilters } from "@/core/filters";
import { fmtNumber, fmtPct, fmtRelative } from "@/core/format";
import { PAGE_LABELS } from "@/core/labels";
import { useApi } from "@/core/use-api";
import { useUrlState } from "@/core/url-state";
import type { AiUsageResponse, FeatureStat, FeaturesResponse, Topic } from "./types";
import "./usage.css";

export default function UsageScreen() {
  const [tab, setTab] = useUrlState("tab", "features");
  return (
    <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="usage-screen">
      <TabsList>
        <TabsTrigger value="features"><Puzzle aria-hidden /> Fonctionnalités</TabsTrigger>
        <TabsTrigger value="ai"><Bot aria-hidden /> Intelligence artificielle</TabsTrigger>
      </TabsList>
      <TabsContent value="features"><FeaturesTab /></TabsContent>
      <TabsContent value="ai"><AiTab /></TabsContent>
    </Tabs>
  );
}

const page = (p: string) => PAGE_LABELS[p] ?? (p || "–");
const failTone = (pct: number) => (pct >= 10 ? "bad" : pct >= 3 ? "warn" : "ok");
const DAILY = [
  { key: "count", label: "Événements", color: "var(--chart-1)" },
  { key: "failures", label: "Échecs", color: "var(--chart-4)" },
];

function FeaturesTab() {
  const { filters, dates } = useFilters();
  const { data, error, loading, refresh } = useApi<FeaturesResponse>(withFilters("admin/features", filters, dates, ["date", "page"]), { refreshMs: 30000 });
  if (loading) return <LoadingBlock rows={5} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Statistiques indisponibles."} onRetry={refresh} />;
  if (data.totalEvents === 0) return <EmptyState title="Aucun événement sur la période" hint="Les statistiques apparaissent quand les étudiants utilisent le Studio et les cours." />;

  const failureRate = (data.failures / data.totalEvents) * 100;
  const featureCols: Column<FeatureStat>[] = [
    { id: "feature", header: "Fonctionnalité", sortValue: (f) => f.feature, className: "usage-feature-id", cell: (f) => f.feature },
    { id: "page", header: "Page", sortValue: (f) => f.page, hideBelow: "md", cell: (f) => page(f.page) },
    { id: "count", header: "Usages", numeric: true, sortValue: (f) => f.count, cell: (f) => fmtNumber(f.count) },
    { id: "users", header: "Utilisateurs", numeric: true, sortValue: (f) => f.users, hideBelow: "lg", cell: (f) => fmtNumber(f.users) },
    { id: "fail", header: "Échecs", sortValue: (f) => f.failureRate, cell: (f) => <StatusBadge tone={failTone(f.failureRate)}>{fmtPct(f.failureRate)}</StatusBadge> },
    { id: "ms", header: "Durée moy.", numeric: true, sortValue: (f) => f.avgMs, hideBelow: "xl", cell: (f) => `${fmtNumber(f.avgMs)} ms` },
    { id: "last", header: "Dernier usage", sortValue: (f) => (f.lastSeen ? Date.parse(f.lastSeen) : 0), hideBelow: "2xl", nowrap: true, muted: true, cell: (f) => fmtRelative(f.lastSeen) },
  ];
  const topicCols: Column<Topic>[] = [
    { id: "topic", header: "Sujet", grow: true, sortValue: (t) => t.topic, cell: (t) => t.topic },
    { id: "page", header: "Cours", sortValue: (t) => t.page, hideBelow: "md", nowrap: true, muted: true, cell: (t) => page(t.page) },
    { id: "views", header: "Vues", numeric: true, sortValue: (t) => t.views, cell: (t) => fmtNumber(t.views) },
    { id: "done", header: "Terminés", numeric: true, sortValue: (t) => t.completions, cell: (t) => fmtNumber(t.completions) },
    { id: "rate", header: "Taux", numeric: true, sortValue: (t) => t.completionRate, cell: (t) => `${t.completionRate} %` },
  ];

  return (
    <Stack>
      <StatGrid label="Utilisation sur la période">
        <StatCard icon={Zap} label="Événements" value={data.totalEvents} hint={describeSpan(filters, dates)} />
        <StatCard icon={Users} label="Utilisateurs actifs" value={data.uniqueUsers} />
        <StatCard icon={TriangleAlert} label="Taux d'échec" value={fmtPct(failureRate)} tone={failureRate > 10 ? "bad" : undefined} hint={`${fmtNumber(data.failures)} échecs`} />
      </StatGrid>
      {data.daily.length > 1 ? (
        <Panel icon={Activity} title="Activité par jour">
          <TimeSeries label="Événements par jour" data={data.daily} series={DAILY} xKey="day" kind="bar" size="sm" />
        </Panel>
      ) : null}
      <Panel icon={Puzzle} title="Fonctionnalités" description="Cliquer sur un en-tête pour trier">
        <DataTable label="Fonctionnalités" rows={data.features} columns={featureCols} rowKey={(f) => `${f.feature}:${f.page}`} initialSort={{ id: "count", dir: "desc" }} pageSize={10} />
      </Panel>
      <Columns layout="two">
        <Panel icon={BookOpen} title="Sujets de cours" description="Les plus consultés">
          {data.topics.length ? <DataTable label="Sujets" rows={data.topics} columns={topicCols} rowKey={(t) => `${t.topic}:${t.page}`} initialSort={{ id: "views", dir: "desc" }} pageSize={10} /> : <p className="row-list__empty">Aucune donnée.</p>}
        </Panel>
        <Stack>
          <Panel icon={SearchX} title="Recherches sans résultat" description="Contenu cherché mais introuvable">
            <RowList empty="Aucune recherche infructueuse." label="Recherches sans résultat">
              {data.zeroHitSearches.map((s) => <Row key={`${s.query}:${s.page}`} label={s.query}>{s.count}×</Row>)}
            </RowList>
          </Panel>
          <Panel icon={PanelTop} title="Activité par page">
            <RankedBars label="Activité par page" format={fmtNumber} items={data.byPage.map((p) => ({ key: p.page, label: page(p.page), value: p.count, hint: p.failures ? `${p.failures} échecs` : undefined }))} />
          </Panel>
          <Panel icon={ImageIcon} title="Captures PDF et schémas">
            <ul className="usage-coverage">
              {data.snapshotCoverage.map((c) => <li key={c.id}><div className="usage-coverage__value">{fmtNumber(c.count)}</div><div className="usage-coverage__label">{c.label}</div></li>)}
            </ul>
          </Panel>
        </Stack>
      </Columns>
    </Stack>
  );
}

const AI_SERIES = [
  { key: "count", label: "Appels", color: "var(--chart-1)" },
  { key: "failures", label: "Échecs", color: "var(--chart-4)" },
];

function AiTab() {
  const { filters, dates } = useFilters();
  const { data, error, loading, refresh } = useApi<AiUsageResponse>(withFilters("admin/ai-usage", filters, dates, ["date"]), { refreshMs: 30000 });
  if (loading) return <LoadingBlock rows={5} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Consommation IA indisponible."} onRetry={refresh} />;
  if (data.total === 0) return <EmptyState title="Aucun appel IA sur la période" hint="La consommation du tuteur et de l'assistant apparaîtra ici." />;
  return (
    <Stack>
      <StatGrid label="Consommation IA">
        <StatCard icon={Bot} label="Appels" value={data.total} hint={`${fmtNumber(data.byok)} clé perso · ${fmtNumber(data.serverKey)} clé serveur`} />
        <StatCard icon={TriangleAlert} label="Taux d'échec" value={fmtPct(data.failureRate)} tone={data.failureRate > 10 ? "bad" : undefined} hint={`${fmtNumber(data.retries)} relances`} />
        <StatCard icon={ChartColumn} label="Jetons" value={data.promptTokens + data.completionTokens} hint={`${fmtNumber(data.promptTokens)} entrée · ${fmtNumber(data.completionTokens)} sortie`} />
        <StatCard icon={Timer} label="Latence moyenne" value={`${fmtNumber(data.avgMs)} ms`} />
      </StatGrid>
      <Panel icon={ChartColumn} title="Appels par jour">
        <TimeSeries label="Appels IA par jour" data={data.daily} series={AI_SERIES} xKey="day" kind="bar" size="sm" />
      </Panel>
      <Columns layout="two">
        <Panel icon={Cpu} title="Par modèle">
          <RowList empty="Aucune donnée." label="Par modèle">{data.byModel.map((m) => <Row key={m.model} label={m.model}>{fmtNumber(m.count)} · {fmtNumber(m.tokens)} jetons · {fmtNumber(m.avgMs)} ms</Row>)}</RowList>
        </Panel>
        <Panel icon={Waypoints} title="Par source">
          <RowList empty="Aucune donnée." label="Par source">{data.bySource.map((s) => <Row key={`${s.source}:${s.subject}`} label={`${s.source} · ${s.subject}`}>{fmtNumber(s.count)}{s.failures ? ` · ${s.failures} échecs` : ""}</Row>)}</RowList>
        </Panel>
      </Columns>
    </Stack>
  );
}
