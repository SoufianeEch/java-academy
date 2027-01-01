"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CircleCheck, Star } from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { StatCard } from "@/components/console/stat-card";
import { StatusBadge, type Tone } from "@/components/console/status-badge";
import { ErrorState, LoadingBlock } from "@/components/console/states";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fmtDuration, fmtNumber, fmtPct, fmtRelative } from "@/core/format";
import { COURSE_LABELS, PAGE_LABELS, auditAction, label } from "@/core/labels";
import { useApi } from "@/core/use-api";
import type { AlertsResponse, AuditResponse, ReviewsResponse } from "@/core/api-types";
import type { Overview } from "./types";

const RANGES = { "24h": "24 h", "7d": "7 j", "30d": "30 j", "1y": "12 mois" } as const;
type Range = keyof typeof RANGES;
const chartConfig = { count: { label: "Requêtes", color: "var(--chart-1)" } } satisfies ChartConfig;
const SEVERITY: Record<string, Tone> = { critical: "bad", warning: "warn", warn: "warn", info: "info" };
const SEVERITY_LABEL: Record<string, string> = { critical: "critique", warning: "attention", warn: "attention", info: "info" };

export default function OverviewScreen() {
  const ov = useApi<Overview>("admin/overview", { refreshMs: 15000 });
  const reviews = useApi<ReviewsResponse>("admin/reviews", { refreshMs: 30000 });
  const alerts = useApi<AlertsResponse>("admin/alerts", { refreshMs: 30000 });
  const audit = useApi<AuditResponse>("admin/audit"); // admin only: a 403 simply hides the panel
  const [range, setRange] = useState<Range>("24h");

  if (ov.loading) return <LoadingBlock rows={6} />;
  if (ov.error || !ov.data) return <ErrorState message={ov.error?.message ?? "Données indisponibles."} onRetry={ov.refresh} />;

  const { server, live, traffic, reviews: rv, users, blocked } = ov.data;
  const failures = traffic.byStatus["4xx"] + traffic.byStatus["5xx"];
  const failureRate = traffic.totalRequests ? (failures / traffic.totalRequests) * 100 : 0;
  const pages = Object.entries(traffic.byPage).sort((a, b) => b[1] - a[1]);
  const maxPage = Math.max(1, ...pages.map(([, n]) => n));
  const latest = (reviews.data?.reviews ?? []).slice(0, 5);
  const recentAudit = audit.error ? null : (audit.data?.entries ?? []).slice(0, 5);
  const alertList = alerts.data?.alerts ?? [];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-2">
        <StatCard label="Visiteurs en direct" value={fmtNumber(live.activeUsers)} hint={`sur ${live.windowSec / 60} min`} />
        <StatCard label="Requêtes" value={fmtNumber(traffic.totalRequests)} hint={`${fmtPct(failureRate)} en erreur`} tone={failureRate > 5 ? "bad" : undefined} />
        <StatCard label="Note moyenne" value={rv.total ? `${rv.avgRating.toFixed(1).replace(".", ",")} / 5` : "–"} hint={`${fmtNumber(rv.total)} avis`} />
        <StatCard label="Utilisateurs" value={fmtNumber(users.total)} hint={`${fmtNumber(users.verified)} vérifiés`} />
        <StatCard label="Mémoire" value={`${fmtNumber(server.memoryMb)} Mo`} hint="processus serveur" />
        <StatCard label="Disponibilité" value={fmtDuration(server.uptimeSec)} tone={server.online ? "ok" : "bad"} hint={server.online ? "en ligne" : "hors ligne"} />
      </div>

      <div className="grid gap-3 @4xl/main:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card size="sm">
          <CardHeader>
            <CardTitle>Trafic</CardTitle>
            <CardDescription>Requêtes reçues</CardDescription>
            <CardAction>
              <Tabs value={range} onValueChange={(v) => setRange(v as Range)}>
                <TabsList>{(Object.keys(RANGES) as Range[]).map((r) => <TabsTrigger key={r} value={r}>{RANGES[r]}</TabsTrigger>)}</TabsList>
              </Tabs>
            </CardAction>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="aspect-auto h-56 w-full">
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
                <Area dataKey="count" type="monotone" stroke="var(--color-count)" strokeWidth={2} fill="url(#fillCount)" isAnimationActive={false} />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardTitle>À surveiller</CardTitle>
            <CardDescription>{alertList.length ? `${alertList.length} alerte${alertList.length > 1 ? "s" : ""} active${alertList.length > 1 ? "s" : ""}` : "Aucune alerte active"}</CardDescription>
            <CardAction><Link href="/alerts" className="text-xs text-primary hover:underline dark:text-ring">Gérer</Link></CardAction>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {alerts.loading ? <LoadingBlock rows={2} /> : alertList.length === 0 ? (
              <p className="flex items-center gap-2 text-muted-foreground"><CircleCheck className="size-4 text-success" aria-hidden /> Tout fonctionne normalement.</p>
            ) : alertList.slice(0, 4).map((a) => (
              <div key={a.id} className="space-y-0.5 rounded-md border p-2">
                <div className="flex items-center gap-2"><StatusBadge tone={SEVERITY[a.severity] ?? "neutral"}>{SEVERITY_LABEL[a.severity] ?? a.severity}</StatusBadge><span className="truncate font-medium">{a.title}</span></div>
                <p className="text-xs text-muted-foreground">{a.detail}</p>
              </div>
            ))}
            <div className="divide-y border-t pt-2 text-xs">
              <Row label="Java"><StatusBadge tone={server.java.ok ? "ok" : "bad"}>{server.java.ok ? server.java.version : "indisponible"}</StatusBadge></Row>
              <Row label="LSP"><StatusBadge tone={server.lsp.available ? "ok" : "warn"}>{server.lsp.available ? `${server.lsp.activeSessions}/${server.lsp.maxSessions}` : "indisponible"}</StatusBadge></Row>
              <Row label="SQL"><StatusBadge tone="info">{server.sql.engine}</StatusBadge></Row>
              <Row label="Bloqués"><span className="tabular">{fmtNumber(blocked.ips)} IP · {fmtNumber(blocked.emails)} e-mails</span></Row>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-3 @3xl/main:grid-cols-2 @6xl/main:grid-cols-3">
        <Card size="sm">
          <CardHeader>
            <CardTitle>Derniers avis</CardTitle>
            <CardAction><Link href="/reviews" className="inline-flex items-center gap-1 text-xs text-primary hover:underline dark:text-ring">Tout voir <ArrowRight className="size-3" aria-hidden /></Link></CardAction>
          </CardHeader>
          <CardContent className="divide-y text-sm">
            {latest.length === 0 ? <p className="text-muted-foreground">Aucun avis pour le moment.</p> : latest.map((r) => (
              <Link key={r.id} href={`/reviews?q=${encodeURIComponent(r.message.slice(0, 40))}`} className="flex items-start gap-2 py-2 first:pt-0 last:pb-0 hover:text-primary">
                <span className="tabular mt-0.5 inline-flex shrink-0 items-center gap-0.5 font-medium">{r.rating}<Star className="size-3 fill-current text-warning" aria-hidden /></span>
                <span className="min-w-0">
                  <span className="line-clamp-2">{r.message}</span>
                  <span className="text-xs text-muted-foreground">{label(COURSE_LABELS, r.course)} · {fmtRelative(r.created_at)}</span>
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader><CardTitle>Pages les plus vues</CardTitle><CardDescription>Depuis le démarrage du serveur</CardDescription></CardHeader>
          <CardContent className="space-y-2.5">
            {pages.map(([id, n]) => (
              <div key={id} className="space-y-1">
                <div className="flex justify-between text-sm"><span>{PAGE_LABELS[id] ?? id}</span><span className="tabular text-muted-foreground">{fmtNumber(n)}</span></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(n / maxPage) * 100}%` }} /></div>
              </div>
            ))}
          </CardContent>
        </Card>

        {recentAudit ? (
          <Card size="sm" className="@3xl/main:col-span-2 @6xl/main:col-span-1">
            <CardHeader>
              <CardTitle>Activité d&apos;administration</CardTitle>
              <CardAction><Link href="/audit" className="inline-flex items-center gap-1 text-xs text-primary hover:underline dark:text-ring">Journal <ArrowRight className="size-3" aria-hidden /></Link></CardAction>
            </CardHeader>
            <CardContent className="divide-y text-sm">
              {recentAudit.length === 0 ? <p className="text-muted-foreground">Aucune action récente.</p> : recentAudit.map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                  <span className="min-w-0 truncate">{auditAction(e.action)} <span className="font-mono text-xs text-muted-foreground">{e.target}</span></span>
                  <span className="shrink-0 text-xs text-muted-foreground">{fmtRelative(e.ts)}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex items-center justify-between py-1.5 first:pt-0 last:pb-0"><span className="text-muted-foreground">{label}</span>{children}</div>;
}
