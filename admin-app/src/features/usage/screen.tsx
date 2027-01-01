"use client";

import { BookOpen, Bot, ChartColumn, Cpu, ImageIcon, PanelTop, Puzzle, SearchX, Waypoints } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { DataTable, type Column } from "@/components/console/data-table";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/console/states";
import { StatCard } from "@/components/console/stat-card";
import { StatusBadge } from "@/components/console/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fmtNumber, fmtPct, fmtRelative } from "@/core/format";
import { PAGE_LABELS } from "@/core/labels";
import { useApi } from "@/core/use-api";
import { useUrlState } from "@/core/url-state";
import type { AiUsageResponse, FeatureStat, FeaturesResponse, Topic } from "./types";

export default function UsageScreen() {
  const [tab, setTab] = useUrlState("tab", "features");
  return (
    <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
      <TabsList>
        <TabsTrigger value="features"><Puzzle aria-hidden /> Fonctionnalités</TabsTrigger>
        <TabsTrigger value="ai"><Bot aria-hidden /> Intelligence artificielle</TabsTrigger>
      </TabsList>
      <TabsContent value="features" className="mt-3"><FeaturesTab /></TabsContent>
      <TabsContent value="ai" className="mt-3"><AiTab /></TabsContent>
    </Tabs>
  );
}

const page = (p: string) => PAGE_LABELS[p] ?? (p || "–");
const failTone = (pct: number) => (pct >= 10 ? "bad" : pct >= 3 ? "warn" : "ok");

function FeaturesTab() {
  const { data, error, loading, refresh } = useApi<FeaturesResponse>("admin/features", { refreshMs: 30000 });
  if (loading) return <LoadingBlock rows={5} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Statistiques indisponibles."} onRetry={refresh} />;
  if (data.totalEvents === 0) return <EmptyState title="Aucun événement" hint="Les statistiques apparaissent quand les étudiants utilisent le Studio et les cours." />;

  const failureRate = data.totalEvents ? (data.failures / data.totalEvents) * 100 : 0;
  const maxPage = Math.max(1, ...data.byPage.map((p) => p.count));

  const featureCols: Column<FeatureStat>[] = [
    { id: "feature", header: "Fonctionnalité", sortValue: (f) => f.feature, className: "text-xs", cell: (f) => f.feature },
    { id: "page", header: "Page", sortValue: (f) => f.page, className: "hidden @2xl/main:table-cell", cell: (f) => page(f.page) },
    { id: "count", header: "Usages", align: "right", sortValue: (f) => f.count, cell: (f) => fmtNumber(f.count) },
    { id: "users", header: "Utilisateurs", align: "right", sortValue: (f) => f.users, className: "hidden @3xl/main:table-cell", cell: (f) => fmtNumber(f.users) },
    { id: "fail", header: "Échecs", sortValue: (f) => f.failureRate, cell: (f) => <StatusBadge tone={failTone(f.failureRate)}>{fmtPct(f.failureRate)}</StatusBadge> },
    { id: "ms", header: "Durée moy.", align: "right", sortValue: (f) => f.avgMs, className: "hidden @4xl/main:table-cell", cell: (f) => `${fmtNumber(f.avgMs)} ms` },
    { id: "last", header: "Dernier usage", sortValue: (f) => (f.lastSeen ? Date.parse(f.lastSeen) : 0), className: "hidden whitespace-nowrap text-muted-foreground @5xl/main:table-cell", cell: (f) => fmtRelative(f.lastSeen) },
  ];
  const topicCols: Column<Topic>[] = [
    { id: "topic", header: "Sujet", sortValue: (t) => t.topic, className: "max-w-0 w-full", cell: (t) => <span className="block truncate">{t.topic}</span> },
    { id: "page", header: "Cours", sortValue: (t) => t.page, className: "hidden whitespace-nowrap text-muted-foreground @2xl/main:table-cell", cell: (t) => page(t.page) },
    { id: "views", header: "Vues", align: "right", sortValue: (t) => t.views, cell: (t) => fmtNumber(t.views) },
    { id: "done", header: "Terminés", align: "right", sortValue: (t) => t.completions, cell: (t) => fmtNumber(t.completions) },
    { id: "rate", header: "Taux", align: "right", sortValue: (t) => t.completionRate, cell: (t) => `${t.completionRate} %` },
  ];

  return (
    <div className="stack">
      <div className="stat-grid">
        <StatCard label="Événements" value={fmtNumber(data.totalEvents)} />
        <StatCard label="Utilisateurs actifs" value={fmtNumber(data.uniqueUsers)} />
        <StatCard label="Taux d'échec" value={fmtPct(failureRate)} tone={failureRate > 10 ? "bad" : undefined} hint={`${fmtNumber(data.failures)} échecs`} />
      </div>
      <Card size="sm">
        <CardHeader><CardTitle className="card-title-row"><ImageIcon className="title-icon" aria-hidden /> Captures PDF et schémas par cours</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-3 text-sm">
          {data.snapshotCoverage.map((c) => (
            <div key={c.id}><div className="tabular font-heading text-xl">{fmtNumber(c.count)}</div><div className="text-xs text-muted-foreground">{c.label}</div></div>
          ))}
        </CardContent>
      </Card>

      <Card size="sm">
        <CardHeader><CardTitle className="card-title-row"><Puzzle className="title-icon" aria-hidden /> Fonctionnalités</CardTitle><CardDescription>Cliquer sur un en-tête pour trier</CardDescription></CardHeader>
        <CardContent><DataTable label="Fonctionnalités" rows={data.features} columns={featureCols} rowKey={(f) => `${f.feature}:${f.page}`} initialSort={{ id: "count", dir: "desc" }} pageSize={10} /></CardContent>
      </Card>

      <div className="columns-2">
        <Card size="sm">
          <CardHeader><CardTitle className="card-title-row"><BookOpen className="title-icon" aria-hidden /> Sujets de cours</CardTitle><CardDescription>Les plus consultés</CardDescription></CardHeader>
          <CardContent>{data.topics.length ? <DataTable label="Sujets" rows={data.topics} columns={topicCols} rowKey={(t) => `${t.topic}:${t.page}`} initialSort={{ id: "views", dir: "desc" }} pageSize={10} /> : <p className="text-sm text-muted-foreground">Aucune donnée.</p>}</CardContent>
        </Card>
        <div className="stack">
          <Card size="sm">
            <CardHeader><CardTitle className="card-title-row"><SearchX className="title-icon" aria-hidden /> Recherches sans résultat</CardTitle><CardDescription>Contenu que les étudiants cherchent et ne trouvent pas</CardDescription></CardHeader>
            <CardContent className="row-list">
              {data.zeroHitSearches.length === 0 ? <p className="text-muted-foreground">Aucune recherche infructueuse.</p> : data.zeroHitSearches.map((s) => (
                <div key={`${s.query}:${s.page}`} className="list-row">
                  <span className="truncate">{s.query}</span><span className="tabular shrink-0 text-muted-foreground">{s.count}×</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card size="sm">
            <CardHeader><CardTitle className="card-title-row"><PanelTop className="title-icon" aria-hidden /> Activité par page</CardTitle></CardHeader>
            <CardContent className="space-y-2.5">
              {data.byPage.map((p) => (
                <div key={p.page} className="space-y-1">
                  <div className="flex justify-between text-sm"><span>{page(p.page)}</span><span className="tabular text-muted-foreground">{fmtNumber(p.count)}{p.failures ? ` · ${p.failures} échecs` : ""}</span></div>
                  <div className="meter-track"><div className="meter-fill" style={{ width: `${(p.count / maxPage) * 100}%` }} /></div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

const aiChart = { count: { label: "Appels", color: "var(--chart-1)" }, failures: { label: "Échecs", color: "var(--chart-4)" } } satisfies ChartConfig;

function AiTab() {
  const { data, error, loading, refresh } = useApi<AiUsageResponse>("admin/ai-usage", { refreshMs: 30000 });
  if (loading) return <LoadingBlock rows={5} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Consommation IA indisponible."} onRetry={refresh} />;
  if (data.total === 0) return <EmptyState title="Aucun appel IA" hint="La consommation du tuteur et de l'assistant apparaîtra ici." />;
  return (
    <div className="stack">
      <div className="stat-grid">
        <StatCard label="Appels" value={fmtNumber(data.total)} hint={`${fmtNumber(data.byok)} avec clé perso · ${fmtNumber(data.serverKey)} clé serveur`} />
        <StatCard label="Taux d'échec" value={fmtPct(data.failureRate)} tone={data.failureRate > 10 ? "bad" : undefined} hint={`${fmtNumber(data.retries)} relances · ${fmtNumber(data.repairs)} réparations`} />
        <StatCard label="Jetons" value={fmtNumber(data.promptTokens + data.completionTokens)} hint={`${fmtNumber(data.promptTokens)} entrée · ${fmtNumber(data.completionTokens)} sortie`} />
        <StatCard label="Latence moyenne" value={`${fmtNumber(data.avgMs)} ms`} />
      </div>
      <Card size="sm">
        <CardHeader><CardTitle className="card-title-row"><ChartColumn className="title-icon" aria-hidden /> Appels par jour</CardTitle></CardHeader>
        <CardContent>
          <ChartContainer config={aiChart} className="aspect-auto h-48 w-full">
            <BarChart data={data.daily} margin={{ left: 0, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="count" fill="var(--color-count)" radius={3} isAnimationActive={false} />
              <Bar dataKey="failures" fill="var(--color-failures)" radius={3} isAnimationActive={false} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
      <div className="columns-2">
        <Card size="sm"><CardHeader><CardTitle className="card-title-row"><Cpu className="title-icon" aria-hidden /> Par modèle</CardTitle></CardHeader>
          <CardContent className="row-list">{data.byModel.map((m) => (
            <div key={m.model} className="list-row"><span className="truncate text-xs">{m.model}</span><span className="tabular shrink-0 text-muted-foreground">{fmtNumber(m.count)} · {fmtNumber(m.tokens)} jetons · {fmtNumber(m.avgMs)} ms</span></div>
          ))}</CardContent></Card>
        <Card size="sm"><CardHeader><CardTitle className="card-title-row"><Waypoints className="title-icon" aria-hidden /> Par source</CardTitle></CardHeader>
          <CardContent className="row-list">{data.bySource.map((s) => (
            <div key={`${s.source}:${s.subject}`} className="list-row"><span>{s.source} · {s.subject}</span><span className="tabular text-muted-foreground">{fmtNumber(s.count)}{s.failures ? ` · ${s.failures} échecs` : ""}</span></div>
          ))}</CardContent></Card>
      </div>
    </div>
  );
}
