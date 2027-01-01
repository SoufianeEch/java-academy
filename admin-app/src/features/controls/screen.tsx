"use client";

import { useState } from "react";
import { Gauge, LayoutGrid, Megaphone, Palette, Power, Server, ToggleRight } from "lucide-react";
import { ConfirmAction } from "@/components/console/confirm-action";
import { ErrorState, LoadingBlock } from "@/components/console/states";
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
import { StatusBadge } from "@/components/console/status-badge";
import type { Appearance, Banner, CatalogEntry, Config, Limits, Report } from "./types";

export default function ControlsScreen() {
  const cfg = useApi<Config>("admin/config");
  const rep = useApi<Report>("admin/server-report");
  if (cfg.loading || rep.loading) return <LoadingBlock rows={6} />;
  if (cfg.error || !cfg.data) return <ErrorState message={cfg.error?.message ?? "Configuration indisponible."} onRetry={cfg.refresh} />;
  if (rep.error || !rep.data) return <ErrorState message={rep.error?.message ?? "Rapport indisponible."} onRetry={rep.refresh} />;
  const reload = () => { void cfg.refresh(); void rep.refresh(); };
  return (
    <div className="columns-2">
      <div className="stack">
        <PowerCard report={rep.data} onChanged={reload} />
        <FlagsCard config={cfg.data} onChanged={reload} />
        <CatalogCard catalog={cfg.data.catalog} onChanged={reload} />
      </div>
      <div className="stack">
        <ServicesCard report={rep.data} onChanged={reload} />
        <LimitsCard key={JSON.stringify(cfg.data.limits)} limits={cfg.data.limits} todayCalls={cfg.data.todayServerAiCalls} onChanged={reload} />
        <BannerCard key={JSON.stringify(cfg.data.platform.banner)} banner={cfg.data.platform.banner} onChanged={reload} />
        <AppearanceCard key={JSON.stringify(cfg.data.platform.appearance)} appearance={cfg.data.platform.appearance} onChanged={reload} />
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
    <Card size="sm">
      <CardHeader>
        <CardTitle className="card-title-row"><Power className="title-icon" aria-hidden /> Alimentation</CardTitle>
        <CardDescription>{online ? "La plateforme répond aux utilisateurs." : report.power.message}</CardDescription>
      </CardHeader>
      <CardContent className="field-row">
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
    <Card size="sm">
      <CardHeader><CardTitle className="card-title-row"><Server className="title-icon" aria-hidden /> Services</CardTitle><CardDescription>Désactiver un service renvoie une erreur propre côté utilisateur.</CardDescription></CardHeader>
      <CardContent className="divide-y">
        {report.services.map((s) => (
          <div key={s.id} className="list-row list-row--roomy">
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
    <Card size="sm">
      <CardHeader><CardTitle className="card-title-row"><ToggleRight className="title-icon" aria-hidden /> Options côté client</CardTitle><CardDescription>Activent ou masquent des fonctions dans le navigateur des étudiants.</CardDescription></CardHeader>
      <CardContent className="divide-y">
        {config.flags.map((f) => (
          <div key={f.id} className="list-row list-row--roomy">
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
    <Card size="sm">
      <CardHeader><CardTitle className="card-title-row"><Gauge className="title-icon" aria-hidden /> Limites de débit</CardTitle><CardDescription>{fmtNumber(todayCalls)} appels IA serveur aujourd'hui</CardDescription></CardHeader>
      <CardContent className="stack">
        <div className="form-grid">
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
    <Card size="sm">
      <CardHeader><CardTitle className="card-title-row"><Megaphone className="title-icon" aria-hidden /> Bannière d'annonce</CardTitle><CardDescription>Affichée en haut de toutes les pages publiques.</CardDescription></CardHeader>
      <CardContent className="stack">
        <div className="field-row">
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
        <div className="form-grid">
          <div className="space-y-1.5">
            <Label htmlFor="banner-url" className="text-xs text-muted-foreground">Lien (facultatif)</Label>
            <Input id="banner-url" className="text-xs" value={draft.linkUrl} onChange={(e) => setDraft({ ...draft, linkUrl: e.target.value })} />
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

const PALETTES = ["daylight", "cahier", "sage", "mist", "blush", "chalk", "honey", "lilac", "coral", "orchid", "latte", "mint", "cyberlight", "sunset", "obsidian", "carbon", "roast", "forest", "midnight", "dusk", "solar", "wine", "lagoon", "ember", "synthwave", "matcha", "cyber", "nordic"];
const MONO_FONTS = ["ibm-plex", "source-code", "fira-code", "jetbrains", "basically-a-mono", "intel-one-mono"];
const RADII = ["sharp", "compact", "soft", "round", "xl"];
const asItems = (list: string[]) => Object.fromEntries(list.map((v) => [v, v]));

function AppearanceCard({ appearance, onChanged }: { appearance: Appearance; onChanged: () => void }) {
  const [draft, setDraft] = useState(appearance);
  const dirty = JSON.stringify(draft) !== JSON.stringify(appearance);
  const save = async () => {
    if (await act(() => api.post("admin/platform", { appearance: draft }), "Apparence enregistrée")) onChanged();
  };
  const pick = (label: string, id: string, value: string, list: string[], key: keyof Appearance) => (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">{label}</Label>
      <Select value={value} onValueChange={(v) => setDraft({ ...draft, [key]: String(v) })} items={asItems(list)}>
        <SelectTrigger id={id} className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent>{list.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );
  return (
    <Card size="sm">
      <CardHeader><CardTitle className="card-title-row"><Palette className="title-icon" aria-hidden /> Apparence par défaut</CardTitle><CardDescription>Ce que voient les nouveaux étudiants au premier chargement.</CardDescription></CardHeader>
      <CardContent className="stack">
        <div className="form-grid--3">
          {pick("Palette", "ap-palette", draft.defaultPalette, PALETTES, "defaultPalette")}
          {pick("Police de code", "ap-mono", draft.defaultMonoFont, MONO_FONTS, "defaultMonoFont")}
          {pick("Arrondis", "ap-radius", draft.defaultRadius, RADII, "defaultRadius")}
        </div>
        <div className="field-row">
          <div><Label htmlFor="ap-enforce">Imposer à tous</Label><p className="text-xs text-muted-foreground">Ignore les choix personnels des étudiants.</p></div>
          <Switch id="ap-enforce" aria-label="Imposer l'apparence à tous" checked={draft.enforceGlobal} onCheckedChange={(v) => setDraft({ ...draft, enforceGlobal: v })} />
        </div>
        <Button size="sm" onClick={() => void save()} disabled={!dirty}>Enregistrer</Button>
      </CardContent>
    </Card>
  );
}

const STATUS_ITEMS = { default: "Par défaut", active: "Actif", soon: "Bientôt", hidden: "Masqué" };

function CatalogCard({ catalog, onChanged }: { catalog: CatalogEntry[]; onChanged: () => void }) {
  const set = async (c: CatalogEntry, status: string) => {
    if (await act(() => api.post("admin/platform", { catalog: { [c.id]: status } }), `${c.title} : ${STATUS_ITEMS[status as keyof typeof STATUS_ITEMS] ?? status}`)) onChanged();
  };
  return (
    <Card size="sm">
      <CardHeader><CardTitle className="card-title-row"><LayoutGrid className="title-icon" aria-hidden /> Catalogue des cours</CardTitle><CardDescription>Visibilité de chaque cours sur la page d'accueil.</CardDescription></CardHeader>
      <CardContent className="divide-y">
        {catalog.map((c) => (
          <div key={c.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
            <div className="min-w-0 text-sm">
              <div className="truncate font-medium">{c.title}</div>
              <div className="text-xs text-muted-foreground">Défaut : {STATUS_ITEMS[c.defaultStatus as keyof typeof STATUS_ITEMS] ?? c.defaultStatus}{c.overridden ? " · modifié" : ""}</div>
            </div>
            <div className="flex items-center gap-2">
              {c.overridden ? <StatusBadge tone="info">modifié</StatusBadge> : null}
              <Select value={c.overridden ? c.effectiveStatus : "default"} onValueChange={(v) => void set(c, String(v))} items={STATUS_ITEMS}>
                <SelectTrigger size="sm" className="w-32" aria-label={`Statut de ${c.title}`}><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(STATUS_ITEMS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
