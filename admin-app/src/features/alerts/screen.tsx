"use client";

import { useState } from "react";
import { BellRing, CircleCheck, Gauge, Save, Send, Webhook } from "lucide-react";
import { Columns, Stack } from "@/blocks/layout";
import { Panel } from "@/blocks/panel";
import { Field, FormActions, SettingList, SettingRow } from "@/blocks/setting-row";
import { ErrorState, LoadingBlock } from "@/blocks/states";
import { StatusBadge } from "@/blocks/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { api } from "@/core/api";
import { SEVERITY_LABELS, SEVERITY_TONE } from "@/core/labels";
import { act } from "@/core/notify";
import { invalidateQueries } from "@/core/query";
import { useApi } from "@/core/use-api";
import type { AlertsConfig, AlertsResponse } from "./types";
import "./alerts.css";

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
    <Stack className="alerts-screen">
      <Panel icon={BellRing} title="Alertes actives" description={data.count ? `${data.count} en cours` : "Aucune alerte en cours"}>
        {data.alerts.length === 0 ? (
          <p className="alerts-ok"><CircleCheck className="alerts-ok__icon" aria-hidden /> Tout fonctionne normalement.</p>
        ) : (
          <ul className="alerts-list">
            {data.alerts.map((a) => (
              <li key={a.id} className="alerts-item">
                <div className="alerts-item__head">
                  <StatusBadge tone={SEVERITY_TONE[a.severity] ?? "neutral"}>{SEVERITY_LABELS[a.severity] ?? a.severity}</StatusBadge>
                  <strong className="alerts-item__title">{a.title}</strong>
                  {a.metric ? <span className="alerts-item__metric">{a.metric}</span> : null}
                </div>
                <p className="alerts-item__detail">{a.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <ConfigForm key={JSON.stringify(data.config)} config={data.config} />
    </Stack>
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
    <form className="alerts-config" onSubmit={save}>
      <Stack>
        <Columns layout="two">
          <Panel icon={Webhook} title="Notification" description="Un webhook (Discord, Slack…) reçoit les alertes critiques.">
            <div className="stack">
              <SettingList legend="Envoi">
                <SettingRow htmlFor="alerts-on" label="Envoyer les alertes critiques">
                  <Switch id="alerts-on" aria-label="Envoyer les alertes critiques" checked={draft.enabled} onCheckedChange={(v) => setDraft({ ...draft, enabled: v })} />
                </SettingRow>
              </SettingList>
              <Field htmlFor="alerts-url" label="URL du webhook">
                <div className="alerts-webhook">
                  <Input id="alerts-url" type="url" placeholder="https://…" value={draft.webhookUrl} onChange={(e) => setDraft({ ...draft, webhookUrl: e.target.value })} />
                  <Button type="button" variant="outline" onClick={() => void test()} disabled={testing || !config.hasWebhook || dirty} title={dirty ? "Enregistrez d'abord" : undefined}><Send data-icon="inline-start" /> Tester</Button>
                </div>
              </Field>
              <SettingList legend="Fréquence">
                <SettingRow htmlFor="alerts-cooldown" label="Délai minimum entre deux envois" unit="min">
                  <Input id="alerts-cooldown" type="number" min={5} max={1440} className="alerts-number" value={draft.cooldownMin} onChange={(e) => setDraft({ ...draft, cooldownMin: Number(e.target.value) })} />
                </SettingRow>
              </SettingList>
            </div>
          </Panel>
          <Panel icon={Gauge} title="Seuils de déclenchement" description="Une alerte apparaît quand la valeur dépasse le seuil.">
            <SettingList legend="Seuils de déclenchement">
              {THRESHOLDS.map((t) => (
                <SettingRow key={t.key} htmlFor={`th-${t.key}`} label={t.label} hint={t.hint} unit={t.unit}>
                  <Input id={`th-${t.key}`} type="number" min={t.min} max={t.max} className="alerts-number" value={draft.thresholds[t.key]} onChange={(e) => setDraft({ ...draft, thresholds: { ...draft.thresholds, [t.key]: Number(e.target.value) } })} />
                </SettingRow>
              ))}
            </SettingList>
          </Panel>
        </Columns>
        <FormActions><Button type="submit" disabled={!dirty}><Save data-icon="inline-start" /> Enregistrer les alertes</Button></FormActions>
      </Stack>
    </form>
  );
}
