"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { StatCard } from "@/components/console/stat-card";
import { StatusBadge } from "@/components/console/status-badge";
import { ErrorState, LoadingBlock } from "@/components/console/states";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fmtDuration, fmtNumber, fmtPct } from "@/core/format";
import { PAGE_LABELS } from "@/core/labels";
import { useApi } from "@/core/use-api";
import type { Overview } from "./types";

const RANGES = { "24h": "24 h", "7d": "7 jours", "30d": "30 jours", "1y": "12 mois" } as const;
type Range = keyof typeof RANGES;

const chartConfig = { count: { label: "Requêtes", color: "var(--chart-1)" } } satisfies ChartConfig;

export default function OverviewScreen() {
  const { data, error, loading, refresh } = useApi<Overview>("admin/overview", { refreshMs: 15000 });
  const [range, setRange] = useState<Range>("24h");

  if (loading) return <LoadingBlock rows={6} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Données indisponibles."} onRetry={refresh} />;

  const { server, live, traffic, reviews, users, blocked } = data;
  const failures = traffic.byStatus["4xx"] + traffic.byStatus["5xx"];
  const failureRate = traffic.totalRequests ? (failures / traffic.totalRequests) * 100 : 0;
  const pages = Object.entries(traffic.byPage).sort((a, b) => b[1] - a[1]);
  const maxPage = Math.max(1, ...pages.map(([, n]) => n));
  const maxRating = Math.max(1, ...Object.values(reviews.distribution));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Visiteurs en direct" value={fmtNumber(live.activeUsers)} hint={`sur ${live.windowSec / 60} min`} />
        <StatCard label="Requêtes" value={fmtNumber(traffic.totalRequests)} hint={`${fmtPct(failureRate)} en erreur`} tone={failureRate > 5 ? "bad" : undefined} />
        <StatCard label="Note moyenne" value={reviews.total ? `${reviews.avgRating.toFixed(1).replace(".", ",")} / 5` : "–"} hint={`${fmtNumber(reviews.total)} avis`} />
        <StatCard label="Utilisateurs" value={fmtNumber(users.total)} hint={`${fmtNumber(users.verified)} vérifiés · ${fmtNumber(users.guests)} invités`} />
        <StatCard label="Mémoire serveur" value={`${fmtNumber(server.memoryMb)} Mo`} />
        <StatCard label="Disponibilité" value={fmtDuration(server.uptimeSec)} tone={server.online ? "ok" : "bad"} hint={server.online ? "en ligne" : "hors ligne"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Trafic</CardTitle>
            <CardDescription>Requêtes reçues par période</CardDescription>
            <div className="col-start-2 row-span-2 row-start-1 self-start justify-self-end">
              <Tabs value={range} onValueChange={(v) => setRange(v as Range)}>
                <TabsList>
                  {(Object.keys(RANGES) as Range[]).map((r) => (
                    <TabsTrigger key={r} value={r}>{RANGES[r]}</TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
              <AreaChart data={traffic.series[range]} margin={{ left: 0, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="fillCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-count)" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="var(--color-count)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
                <YAxis tickLine={false} axisLine={false} width={36} allowDecimals={false} />
                <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
                <Area dataKey="count" type="monotone" stroke="var(--color-count)" strokeWidth={2} fill="url(#fillCount)" />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pages les plus vues</CardTitle>
            <CardDescription>Depuis le démarrage du serveur</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {pages.map(([id, n]) => (
              <div key={id} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span>{PAGE_LABELS[id] ?? id}</span>
                  <span className="tabular text-muted-foreground">{fmtNumber(n)}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(n / maxPage) * 100}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Santé du système</CardTitle>
            <CardDescription>{server.power.online ? "Plateforme en ligne" : server.power.message}</CardDescription>
          </CardHeader>
          <CardContent className="divide-y text-sm">
            <Row label="Exécution Java"><StatusBadge tone={server.java.ok ? "ok" : "bad"}>{server.java.ok ? server.java.version : "indisponible"}</StatusBadge></Row>
            <Row label="Serveur de langage (LSP)"><StatusBadge tone={server.lsp.available ? "ok" : "warn"}>{server.lsp.available ? `${server.lsp.activeSessions}/${server.lsp.maxSessions} sessions` : "indisponible"}</StatusBadge></Row>
            <Row label="Moteur SQL"><StatusBadge tone="info">{server.sql.engine}</StatusBadge></Row>
            <Row label="Adresses et e-mails bloqués"><span className="tabular">{fmtNumber(blocked.ips)} IP · {fmtNumber(blocked.emails)} e-mails</span></Row>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Répartition des notes</CardTitle>
            <CardDescription>{fmtNumber(reviews.total)} avis au total</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(["5", "4", "3", "2", "1"] as const).map((star) => (
              <div key={star} className="flex items-center gap-3 text-sm">
                <span className="tabular flex w-8 items-center gap-0.5 text-muted-foreground">{star}<Star className="size-3" aria-hidden /></span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(reviews.distribution[star] / maxRating) * 100}%` }} />
                </div>
                <span className="tabular w-6 text-right">{reviews.distribution[star]}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2 first:pt-0 last:pb-0">
      <span className="text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}
