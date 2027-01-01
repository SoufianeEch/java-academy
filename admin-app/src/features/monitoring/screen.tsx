"use client";

import { Activity, Globe, HardDrive, MemoryStick, ScrollText, Server, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { ErrorState, LoadingBlock } from "@/components/console/states";
import { StatCard } from "@/components/console/stat-card";
import { StatusBadge } from "@/components/console/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fmtDateTime, fmtDuration, fmtNumber, fmtPct } from "@/core/format";
import { useApi } from "@/core/use-api";
import type { Analytics, SecurityEvent, Security, ServerReport, Traffic } from "./types";

export default function MonitoringScreen() {
  const [tab, setTab] = useState("traffic");
  return (
    <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
      <TabsList>
        <TabsTrigger value="traffic"><Activity aria-hidden /> Trafic</TabsTrigger>
        <TabsTrigger value="server"><Server aria-hidden /> Serveur</TabsTrigger>
        <TabsTrigger value="security"><ShieldAlert aria-hidden /> Sécurité</TabsTrigger>
      </TabsList>
      <TabsContent value="traffic" className="mt-4"><TrafficTab /></TabsContent>
      <TabsContent value="server" className="mt-4"><ServerTab /></TabsContent>
      <TabsContent value="security" className="mt-4"><SecurityTab /></TabsContent>
    </Tabs>
  );
}

const statusTone = (s: number) => (s >= 500 ? "bad" : s >= 400 ? "warn" : "ok");

function TrafficTab() {
  const a = useApi<Analytics>("admin/analytics", { refreshMs: 20000 });
  const t = useApi<Traffic>("admin/traffic", { refreshMs: 20000 });
  if (a.loading || t.loading) return <LoadingBlock rows={5} />;
  if (a.error || !a.data) return <ErrorState message={a.error?.message ?? "Analyses indisponibles."} onRetry={a.refresh} />;
  if (t.error || !t.data) return <ErrorState message={t.error?.message ?? "Trafic indisponible."} onRetry={t.refresh} />;
  const { visitors, traffic, geo } = a.data;
  const failures = traffic.byStatus["4xx"] + traffic.byStatus["5xx"];
  const failureRate = traffic.totalRequests ? (failures / traffic.totalRequests) * 100 : 0;

  return (
    <div className="stack">
      <div className="stat-grid">
        <StatCard label="Visiteurs uniques" value={fmtNumber(visitors.uniqueVisitors)} hint={`${fmtNumber(visitors.allTimeUniqueVisitors)} depuis le début`} />
        <StatCard label="Pages vues" value={fmtNumber(visitors.pageviews)} hint={`${fmtNumber(visitors.allTimePageviews)} depuis le début`} />
        <StatCard label="Requêtes" value={fmtNumber(traffic.totalRequests)} />
        <StatCard label="Taux d'erreur" value={fmtPct(failureRate)} tone={failureRate > 5 ? "bad" : undefined} hint={`${fmtNumber(failures)} réponses 4xx/5xx`} />
      </div>

      <div className="grid gap-3 @4xl/main:grid-cols-3">
        <Card size="sm" className="@4xl/main:col-span-2">
          <CardHeader><CardTitle className="card-title-row"><ScrollText className="title-icon" aria-hidden /> Dernières requêtes</CardTitle><CardDescription>Les plus récentes d'abord</CardDescription></CardHeader>
          <CardContent>
            <div className="max-h-96 overflow-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow><TableHead>Heure</TableHead><TableHead>Requête</TableHead><TableHead>Statut</TableHead><TableHead className="text-right">Durée</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {t.data.recent.map((r, i) => (
                    <TableRow key={`${r.ts}-${i}`}>
                      <TableCell className="tabular text-muted-foreground">{fmtDateTime(r.ts)}</TableCell>
                      <TableCell className="max-w-64 truncate text-xs"><span className="text-muted-foreground">{r.method}</span> {r.path}</TableCell>
                      <TableCell><StatusBadge tone={statusTone(r.status)}>{r.status}</StatusBadge></TableCell>
                      <TableCell className="tabular text-right text-muted-foreground">{r.ms} ms</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader><CardTitle className="card-title-row"><Globe className="title-icon" aria-hidden /> Pays</CardTitle><CardDescription>Requêtes et visiteurs</CardDescription></CardHeader>
          <CardContent className="row-list">
            {geo.countries.length === 0 ? <p className="text-muted-foreground">Aucune donnée</p> : geo.countries.map((c) => (
              <div key={c.countryCode} className="list-row">
                <span>{c.country}</span>
                <span className="tabular text-muted-foreground">{fmtNumber(c.requests)} · {fmtNumber(c.visitors)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Meter({ label, value, max, suffix }: { label: string; value: number; max: number; suffix: string }) {
  const pct = max ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-sm"><span className="text-muted-foreground">{label}</span><span className="tabular">{fmtNumber(value)} {suffix}</span></div>
      <Progress value={pct} />
    </div>
  );
}

function ServerTab() {
  const { data, error, loading, refresh } = useApi<ServerReport>("admin/server-report", { refreshMs: 15000 });
  if (loading) return <LoadingBlock rows={5} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Rapport indisponible."} onRetry={refresh} />;
  const { process: p, host, storageKb, services, power } = data;
  return (
    <div className="stack">
      <div className="stat-grid">
        <StatCard label="Disponibilité" value={fmtDuration(p.uptimeSec)} tone={power.online ? "ok" : "bad"} hint={power.online ? "en ligne" : "hors ligne"} />
        <StatCard label="Processus" value={`Node ${p.nodeVersion.replace(/^v/, "")}`} hint={`${p.platform} · pid ${p.pid}`} />
        <StatCard label="Processeurs" value={fmtNumber(host.cpus)} hint={`charge ${host.loadAvg.map((n) => n.toFixed(2)).join(" · ")}`} />
        <StatCard label="Mémoire hôte" value={`${host.usedMemPct} %`} tone={host.usedMemPct > 85 ? "bad" : undefined} hint={`${fmtNumber(host.totalMemMb - host.freeMemMb)} sur ${fmtNumber(host.totalMemMb)} Mo`} />
      </div>
      <div className="grid gap-3 @3xl/main:grid-cols-2">
        <Card size="sm">
          <CardHeader><CardTitle className="card-title-row"><MemoryStick className="title-icon" aria-hidden /> Mémoire du processus</CardTitle></CardHeader>
          <CardContent className="stack">
            <Meter label="Résident (RSS)" value={p.rssMb} max={host.totalMemMb} suffix="Mo" />
            <Meter label="Tas utilisé" value={p.heapUsedMb} max={p.heapTotalMb} suffix="Mo" />
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader><CardTitle className="card-title-row"><HardDrive className="title-icon" aria-hidden /> Stockage</CardTitle><CardDescription>Taille des fichiers de données</CardDescription></CardHeader>
          <CardContent className="row-list">
            {Object.entries(storageKb).map(([k, kb]) => (
              <div key={k} className="flex justify-between py-2 first:pt-0 last:pb-0"><span className="text-muted-foreground capitalize">{k}</span><span className="tabular">{kb >= 1024 ? `${(kb / 1024).toFixed(1)} Mo` : `${kb.toFixed(1)} Ko`}</span></div>
            ))}
          </CardContent>
        </Card>
      </div>
      <Card size="sm">
        <CardHeader><CardTitle className="card-title-row"><Server className="title-icon" aria-hidden /> Services</CardTitle></CardHeader>
        <CardContent className="grid gap-x-8 divide-y text-sm @3xl/main:grid-cols-2 @3xl/main:divide-y-0">
          {services.map((s) => (
            <div key={s.id} className="flex items-center justify-between py-2">
              <div className="min-w-0"><div>{s.name}</div><div className="truncate text-xs text-muted-foreground">{s.route}</div></div>
              <StatusBadge tone={s.enabled ? "ok" : "bad"}>{s.enabled ? "actif" : "désactivé"}</StatusBadge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

const EVENTS: Record<string, string> = { admin_login: "Connexion admin", admin_login_failed: "Échec de connexion admin", admin_logout: "Déconnexion admin" };

function SecurityTab() {
  const { data, error, loading, refresh } = useApi<Security>("admin/security", { refreshMs: 20000 });
  if (loading) return <LoadingBlock rows={4} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Sécurité indisponible."} onRetry={refresh} />;
  return (
    <div className="stack">
      <div className="stat-grid">
        <StatCard label="Codes OTP échoués" value={fmtNumber(data.failedOtp)} tone={data.failedOtp > 0 ? "warn" : undefined} />
        <StatCard label="Requêtes limitées" value={fmtNumber(data.rateLimited)} />
        <StatCard label="Tentatives bloquées" value={fmtNumber(data.blockedHits)} />
      </div>
      <Card size="sm">
        <CardHeader><CardTitle className="card-title-row"><ShieldAlert className="title-icon" aria-hidden /> Événements récents</CardTitle></CardHeader>
        <CardContent>
          <div className="rounded-lg border">
            <Table>
              <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Événement</TableHead><TableHead>Compte</TableHead><TableHead>Résultat</TableHead></TableRow></TableHeader>
              <TableBody>
                {data.recent.map((e: SecurityEvent, i) => (
                  <TableRow key={`${e.ts}-${i}`}>
                    <TableCell className="tabular text-muted-foreground">{fmtDateTime(e.ts)}</TableCell>
                    <TableCell>{EVENTS[e.event] ?? e.event}</TableCell>
                    <TableCell className="text-xs">{e.email}</TableCell>
                    <TableCell><StatusBadge tone={e.ok ? "ok" : "bad"}>{e.ok ? "réussi" : "refusé"}</StatusBadge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
