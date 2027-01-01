"use client";

import { useState } from "react";
import { Power } from "lucide-react";
import { ConfirmAction } from "@/components/console/confirm-action";
import { ErrorState, LoadingBlock } from "@/components/console/states";
import { StatusBadge } from "@/components/console/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { api } from "@/core/api";
import { fmtNumber } from "@/core/format";
import { PAGE_LABELS } from "@/core/labels";
import { act } from "@/core/notify";
import { useApi } from "@/core/use-api";
import type { Banner, Config, Limits, Report } from "./types";

export default function ControlsScreen() {
  const cfg = useApi<Config>("admin/config");
  const rep = useApi<Report>("admin/server-report");
  if (cfg.loading || rep.loading) return <LoadingBlock rows={6} />;
  if (cfg.error || !cfg.data) return <ErrorState message={cfg.error?.message ?? "Configuration indisponible."} onRetry={cfg.refresh} />;
  if (rep.error || !rep.data) return <ErrorState message={rep.error?.message ?? "Rapport indisponible."} onRetry={rep.refresh} />;
  const reload = () => { void cfg.refresh(); void rep.refresh(); };
  return (
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <div className="space-y-4">
        <PowerCard report={rep.data} onChanged={reload} />
        <FlagsCard config={cfg.data} onChanged={reload} />
      </div>
      <div className="space-y-4">
        <ServicesCard report={rep.data} onChanged={reload} />
        <LimitsCard key={JSON.stringify(cfg.data.limits)} limits={cfg.data.limits} todayCalls={cfg.data.todayServerAiCalls} onChanged={reload} />
        <BannerCard key={JSON.stringify(cfg.data.platform.banner)} banner={cfg.data.platform.banner} onChanged={reload} />
      </div>
    </div>
  );
}

function PowerCard({ report, onChanged }: { report: Report; onChanged: () => void }) {
  const online = report.power.online;
  const toggle = async () => {
    if (await act(() => api.post("admin/power", { online: !online }), online ? "Plateforme mise hors ligne" : "Plateforme remise en ligne")) onChanged();
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Alimentation</CardTitle>
        <CardDescription>{online ? "La plateforme répond aux utilisateurs." : report.power.message}</CardDescription>
      </CardHeader>
      <CardContent className="flex items-center justify-between">
        <StatusBadge tone={online ? "ok" : "bad"}>{online ? "en ligne" : "hors ligne"}</StatusBadge>
        <ConfirmAction
          destructive={online}
          trigger={<Button variant={online ? "destructive" : "default"} size="sm"><Power data-icon="inline-start" /> {online ? "Mettre hors ligne" : "Remettre en ligne"}</Button>}
          title={online ? "Mettre la plateforme hors ligne ?" : "Remettre la plateforme en ligne ?"}
          description={online ? "Tous les utilisateurs verront la page de maintenance jusqu'à la remise en ligne." : "Les utilisateurs retrouveront l'accès immédiatement."}
          confirmLabel={online ? "Mettre hors ligne" : "Remettre en ligne"}
          onConfirm={toggle}
        />
      </CardContent>
    </Card>
  );
}

function ServicesCard({ report, onChanged }: { report: Report; onChanged: () => void }) {
  const set = async (id: string, enabled: boolean, name: string) => {
    if (await act(() => api.post("admin/services", { service: id, enabled }), `${name} ${enabled ? "activé" : "désactivé"}`)) onChanged();
  };
  return (
    <Card>
      <CardHeader><CardTitle>Services</CardTitle><CardDescription>Désactiver un service renvoie une erreur propre côté utilisateur.</CardDescription></CardHeader>
      <CardContent className="divide-y">
        {report.services.map((s) => (
          <div key={s.id} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
            <div className="min-w-0">
              <Label htmlFor={`svc-${s.id}`} className="text-sm">{s.name}</Label>
              <div className="truncate text-xs text-muted-foreground">{s.desc}</div>
            </div>
            <Switch id={`svc-${s.id}`} checked={s.enabled} onCheckedChange={(v) => void set(s.id, v, s.name)} aria-label={s.name} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function FlagsCard({ config, onChanged }: { config: Config; onChanged: () => void }) {
  const set = async (id: string, enabled: boolean, name: string) => {
    if (await act(() => api.post("admin/flags", { flag: id, enabled }), `${name} ${enabled ? "activée" : "désactivée"}`)) onChanged();
  };
  return (
    <Card>
      <CardHeader><CardTitle>Options côté client</CardTitle><CardDescription>Activent ou masquent des fonctions dans le navigateur des étudiants.</CardDescription></CardHeader>
      <CardContent className="divide-y">
        {config.flags.map((f) => (
          <div key={f.id} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
            <div className="min-w-0">
              <Label htmlFor={`flag-${f.id}`} className="text-sm">{f.name}</Label>
              <div className="text-xs text-muted-foreground">{f.desc} <span className="opacity-70">· {PAGE_LABELS[f.page] ?? f.page}</span></div>
            </div>
            <Switch id={`flag-${f.id}`} checked={f.enabled} onCheckedChange={(v) => void set(f.id, v, f.name)} aria-label={f.name} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

const LIMIT_FIELDS: { key: keyof Limits; label: string; min: number }[] = [
  { key: "runRateLimit", label: "Exécutions Java (req / fenêtre)", min: 1 },
  { key: "aiRateLimit", label: "Tuteur IA (req / fenêtre)", min: 1 },
  { key: "sqlRateLimit", label: "Requêtes SQL (req / fenêtre)", min: 5 },
  { key: "aiDailyServerCap", label: "Plafond IA serveur par jour (0 = illimité)", min: 0 },
];

function LimitsCard({ limits, todayCalls, onChanged }: { limits: Limits; todayCalls: number; onChanged: () => void }) {
  const [draft, setDraft] = useState<Limits>(limits);
  const dirty = LIMIT_FIELDS.some((f) => draft[f.key] !== limits[f.key]);
  const save = async () => {
    if (await act(() => api.post("admin/limits", draft), "Limites enregistrées")) onChanged();
  };
  return (
    <Card>
      <CardHeader><CardTitle>Limites de débit</CardTitle><CardDescription>{fmtNumber(todayCalls)} appels IA serveur aujourd'hui</CardDescription></CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          {LIMIT_FIELDS.map((f) => (
            <div key={f.key} className="space-y-1.5">
              <Label htmlFor={`lim-${f.key}`} className="text-xs text-muted-foreground">{f.label}</Label>
              <Input id={`lim-${f.key}`} type="number" inputMode="numeric" min={f.min} className="tabular" value={draft[f.key]} onChange={(e) => setDraft({ ...draft, [f.key]: Number(e.target.value) })} />
            </div>
          ))}
        </div>
        <Button size="sm" onClick={() => void save()} disabled={!dirty}>Enregistrer</Button>
      </CardContent>
    </Card>
  );
}

const LEVELS = { info: "Information", warn: "Avertissement", danger: "Critique" };

function BannerCard({ banner, onChanged }: { banner: Banner; onChanged: () => void }) {
  const [draft, setDraft] = useState<Banner>(banner);
  const dirty = JSON.stringify(draft) !== JSON.stringify(banner);
  const save = async () => {
    if (await act(() => api.post("admin/platform", { banner: draft }), "Bannière enregistrée")) onChanged();
  };
  return (
    <Card>
      <CardHeader><CardTitle>Bannière d'annonce</CardTitle><CardDescription>Affichée en haut de toutes les pages publiques.</CardDescription></CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="banner-on">Afficher la bannière</Label>
          <Switch id="banner-on" aria-label="Afficher la bannière" checked={draft.enabled} onCheckedChange={(v) => setDraft({ ...draft, enabled: v })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="banner-level" className="text-xs text-muted-foreground">Niveau</Label>
          <Select value={draft.level} onValueChange={(v) => setDraft({ ...draft, level: String(v) })} items={LEVELS}>
            <SelectTrigger id="banner-level" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(LEVELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="banner-text" className="text-xs text-muted-foreground">Message</Label>
          <Input id="banner-text" maxLength={260} value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="banner-url" className="text-xs text-muted-foreground">Lien (facultatif)</Label>
            <Input id="banner-url" className="font-mono text-xs" value={draft.linkUrl} onChange={(e) => setDraft({ ...draft, linkUrl: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="banner-label" className="text-xs text-muted-foreground">Libellé du lien</Label>
            <Input id="banner-label" maxLength={48} value={draft.linkLabel} onChange={(e) => setDraft({ ...draft, linkLabel: e.target.value })} />
          </div>
        </div>
        <Button size="sm" onClick={() => void save()} disabled={!dirty}>Enregistrer</Button>
      </CardContent>
    </Card>
  );
}
