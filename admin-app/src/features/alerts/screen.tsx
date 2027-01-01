"use client";

import { useState } from "react";
import { BellRing, CircleCheck, Gauge, Save, Send, Webhook } from "lucide-react";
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

const THRESHOLDS: { key: keyof AlertsConfig["thresholds"]; label: string; hint: string; min: number; max: number; unit: string }[] = [
  { key: "errorRate5xxPct", label: "Erreurs serveur (5xx)", hint: "Part des requêtes en erreur", min: 1, max: 100, unit: "%" },
  { key: "ramPct", label: "Mémoire de l'hôte", hint: "Mémoire utilisée sur la machine", min: 40, max: 99, unit: "%" },
  { key: "mysqlFailPct", label: "Échecs MySQL", hint: "Requêtes MySQL qui échouent", min: 5, max: 100, unit: "%" },
  { key: "failedOtp24h", label: "Codes OTP échoués", hint: "Sur 24 heures", min: 3, max: 500, unit: "" },
  { key: "storageMb", label: "Stockage des données", hint: "Taille totale des fichiers", min: 50, max: 5000, unit: "Mo" },
];

export default function AlertsScreen() {
  const { data, error, loading, refresh } = useApi<AlertsResponse>("admin/alerts", { refreshMs: 30000 });
  if (loading) return <LoadingBlock rows={5} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Alertes indisponibles."} onRetry={refresh} />;
  return (
    <div className="alerts-screen stack">
      <ActiveAlerts data={data} />
      <ConfigForm key={JSON.stringify(data.config)} config={data.config} />
    </div>
  );
}

function ActiveAlerts({ data }: { data: AlertsResponse }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="card-title-row"><BellRing className="title-icon" aria-hidden /> Alertes actives</CardTitle>
        <CardDescription>{data.count ? `${data.count} en cours` : "Aucune alerte en cours"}</CardDescription>
      </CardHeader>
      <CardContent>
        {data.alerts.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground"><CircleCheck className="size-4 text-success" aria-hidden /> Tout fonctionne normalement.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {data.alerts.map((a) => (
              <li key={a.id} className="space-y-1 rounded-md border p-3">
                <div className="flex items-center gap-2">
                  <StatusBadge tone={SEVERITY[a.severity] ?? "neutral"}>{SEVERITY_LABEL[a.severity] ?? a.severity}</StatusBadge>
                  <strong className="font-medium">{a.title}</strong>
                  {a.metric ? <span className="numeric ml-auto text-muted-foreground">{a.metric}</span> : null}
                </div>
                <p className="text-muted-foreground">{a.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function ConfigForm({ config }: { config: AlertsConfig }) {
  const [draft, setDraft] = useState(config);
  const [testing, setTesting] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(config);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await act(() => api.post("admin/alerts-config", { enabled: draft.enabled, webhookUrl: draft.webhookUrl, cooldownMin: draft.cooldownMin, thresholds: draft.thresholds }), "Alertes enregistrées");
    if (res) invalidateQueries("admin/alerts");
  };
  const test = async () => {
    setTesting(true);
    await act(() => api.post("admin/alerts-test"), "Notification de test envoyée");
    setTesting(false);
  };

  return (
    <form className="alerts-config columns-2" onSubmit={save}>
      <Card size="sm">
        <CardHeader>
          <CardTitle className="card-title-row"><Webhook className="title-icon" aria-hidden /> Notification</CardTitle>
          <CardDescription>Un webhook (Discord, Slack…) reçoit les alertes critiques.</CardDescription>
        </CardHeader>
        <CardContent className="form-section">
          <div className="field-row">
            <Label htmlFor="alerts-on">Envoyer les alertes critiques</Label>
            <Switch id="alerts-on" aria-label="Envoyer les alertes critiques" checked={draft.enabled} onCheckedChange={(v) => setDraft({ ...draft, enabled: v })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="alerts-url" className="form-section__title">URL du webhook</Label>
            <div className="flex gap-2">
              <Input id="alerts-url" type="url" placeholder="https://…" value={draft.webhookUrl} onChange={(e) => setDraft({ ...draft, webhookUrl: e.target.value })} />
              <Button type="button" variant="outline" onClick={() => void test()} disabled={testing || !config.hasWebhook || dirty} title={dirty ? "Enregistrez d'abord" : undefined}>
                <Send data-icon="inline-start" /> Tester
              </Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="alerts-cooldown" className="form-section__title">Délai minimum entre deux envois</Label>
            <div className="setting-row__control">
              <Input id="alerts-cooldown" type="number" min={5} max={1440} className="numeric w-28" value={draft.cooldownMin} onChange={(e) => setDraft({ ...draft, cooldownMin: Number(e.target.value) })} />
              <span className="setting-row__unit">min</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card size="sm">
        <CardHeader>
          <CardTitle className="card-title-row"><Gauge className="title-icon" aria-hidden /> Seuils de déclenchement</CardTitle>
          <CardDescription>Une alerte apparaît quand la valeur dépasse le seuil.</CardDescription>
        </CardHeader>
        <CardContent>
          <fieldset className="row-list">
            <legend className="sr-only">Seuils de déclenchement</legend>
            {THRESHOLDS.map((t) => (
              <div key={t.key} className="setting-row">
                <div className="min-w-0">
                  <Label htmlFor={`th-${t.key}`}>{t.label}</Label>
                  <p className="text-xs text-muted-foreground">{t.hint}</p>
                </div>
                <div className="setting-row__control">
                  <Input id={`th-${t.key}`} type="number" min={t.min} max={t.max} className="numeric w-24" value={draft.thresholds[t.key]} onChange={(e) => setDraft({ ...draft, thresholds: { ...draft.thresholds, [t.key]: Number(e.target.value) } })} />
                  <span className="setting-row__unit">{t.unit}</span>
                </div>
              </div>
            ))}
          </fieldset>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2 @4xl/main:col-span-2">
        <Button type="submit" disabled={!dirty}><Save data-icon="inline-start" /> Enregistrer les alertes</Button>
      </div>
    </form>
  );
}
