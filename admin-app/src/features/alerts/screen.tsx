"use client";

import { useState } from "react";
import { CircleCheck, Send } from "lucide-react";
import { ErrorState, LoadingBlock } from "@/components/console/states";
import { StatusBadge, type Tone } from "@/components/console/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { api } from "@/core/api";
import { act } from "@/core/notify";
import { invalidateQueries } from "@/core/query";
import { useApi } from "@/core/use-api";
import type { AlertsConfig, AlertsResponse } from "./types";

const SEVERITY: Record<string, Tone> = { critical: "bad", warning: "warn", warn: "warn", info: "info" };
const SEVERITY_LABEL: Record<string, string> = { critical: "critique", warning: "attention", warn: "attention", info: "info" };

const THRESHOLDS: { key: keyof AlertsConfig["thresholds"]; label: string; min: number; max: number; unit: string }[] = [
  { key: "errorRate5xxPct", label: "Erreurs 5xx", min: 1, max: 100, unit: "%" },
  { key: "ramPct", label: "Mémoire de l'hôte", min: 40, max: 99, unit: "%" },
  { key: "mysqlFailPct", label: "Échecs MySQL", min: 5, max: 100, unit: "%" },
  { key: "failedOtp24h", label: "Codes OTP échoués (24 h)", min: 3, max: 500, unit: "" },
  { key: "storageMb", label: "Stockage des données", min: 50, max: 5000, unit: "Mo" },
];

export default function AlertsScreen() {
  const { data, error, loading, refresh } = useApi<AlertsResponse>("admin/alerts", { refreshMs: 30000 });
  if (loading) return <LoadingBlock rows={5} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Alertes indisponibles."} onRetry={refresh} />;
  return (
    <div className="grid items-start gap-3 @4xl/main:grid-cols-2">
      <Card size="sm">
        <CardHeader>
          <CardTitle>Alertes actives</CardTitle>
          <CardDescription>{data.count ? `${data.count} en cours` : "Aucune alerte"}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {data.alerts.length === 0 ? (
            <p className="flex items-center gap-2 text-muted-foreground"><CircleCheck className="size-4 text-success" aria-hidden /> Tout fonctionne normalement.</p>
          ) : data.alerts.map((a) => (
            <div key={a.id} className="space-y-1 rounded-md border p-3">
              <div className="flex items-center gap-2"><StatusBadge tone={SEVERITY[a.severity] ?? "neutral"}>{SEVERITY_LABEL[a.severity] ?? a.severity}</StatusBadge><span className="font-medium">{a.title}</span>{a.metric ? <span className="tabular ml-auto text-muted-foreground">{a.metric}</span> : null}</div>
              <p className="text-muted-foreground">{a.detail}</p>
            </div>
          ))}
        </CardContent>
      </Card>
      <ConfigCard key={JSON.stringify(data.config)} config={data.config} />
    </div>
  );
}

function ConfigCard({ config }: { config: AlertsConfig }) {
  const [draft, setDraft] = useState(config);
  const [testing, setTesting] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(config);

  const save = async () => {
    const res = await act(() => api.post("admin/alerts-config", { enabled: draft.enabled, webhookUrl: draft.webhookUrl, cooldownMin: draft.cooldownMin, thresholds: draft.thresholds }), "Alertes enregistrées");
    if (res) invalidateQueries("admin/alerts");
  };
  const test = async () => {
    setTesting(true);
    await act(() => api.post("admin/alerts-test"), "Notification de test envoyée");
    setTesting(false);
  };

  return (
    <Card size="sm">
      <CardHeader><CardTitle>Notification et seuils</CardTitle><CardDescription>Un webhook (Discord, Slack…) reçoit les alertes critiques.</CardDescription></CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="alerts-on">Envoyer les alertes critiques</Label>
          <Switch id="alerts-on" aria-label="Envoyer les alertes critiques" checked={draft.enabled} onCheckedChange={(v) => setDraft({ ...draft, enabled: v })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="alerts-url" className="text-xs text-muted-foreground">URL du webhook</Label>
          <Input id="alerts-url" className="font-mono text-xs" placeholder="https://…" value={draft.webhookUrl} onChange={(e) => setDraft({ ...draft, webhookUrl: e.target.value })} />
        </div>
        <div className="grid gap-3 @lg/main:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="alerts-cooldown" className="text-xs text-muted-foreground">Délai entre deux envois (min)</Label>
            <Input id="alerts-cooldown" type="number" min={5} max={1440} className="tabular" value={draft.cooldownMin} onChange={(e) => setDraft({ ...draft, cooldownMin: Number(e.target.value) })} />
          </div>
          {THRESHOLDS.map((t) => (
            <div key={t.key} className="space-y-1.5">
              <Label htmlFor={`th-${t.key}`} className="text-xs text-muted-foreground">Seuil : {t.label}{t.unit ? ` (${t.unit})` : ""}</Label>
              <Input id={`th-${t.key}`} type="number" min={t.min} max={t.max} className="tabular" value={draft.thresholds[t.key]} onChange={(e) => setDraft({ ...draft, thresholds: { ...draft.thresholds, [t.key]: Number(e.target.value) } })} />
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => void save()} disabled={!dirty}>Enregistrer</Button>
          <Button size="sm" variant="outline" onClick={() => void test()} disabled={testing || !config.hasWebhook || dirty}><Send data-icon="inline-start" /> Envoyer un test</Button>
        </div>
      </CardContent>
    </Card>
  );
}
