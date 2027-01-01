"use client";

import { useState } from "react";
import { Gauge, LayoutGrid, Megaphone, Palette, Power, Save, Server, ToggleRight } from "lucide-react";
import { ConfirmAction } from "@/blocks/confirm-action";
import { Columns, Stack } from "@/blocks/layout";
import { Panel } from "@/blocks/panel";
import { Field, FieldGrid, FormActions, SettingList, SettingRow } from "@/blocks/setting-row";
import { ErrorState, LoadingBlock } from "@/blocks/states";
import { StatusBadge } from "@/blocks/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { api } from "@/core/api";
import { fmtNumber } from "@/core/format";
import { PAGE_LABELS } from "@/core/labels";
import { act } from "@/core/notify";
import { useApi } from "@/core/use-api";
import type { Appearance, Banner, CatalogEntry, Config, Limits, Report } from "./types";
import "./controls.css";

export default function ControlsScreen() {
  const cfg = useApi<Config>("admin/config");
  const rep = useApi<Report>("admin/server-report");
  if (cfg.loading || rep.loading) return <LoadingBlock rows={6} />;
  if (cfg.error || !cfg.data) return <ErrorState message={cfg.error?.message ?? "Configuration indisponible."} onRetry={cfg.refresh} />;
  if (rep.error || !rep.data) return <ErrorState message={rep.error?.message ?? "Rapport indisponible."} onRetry={rep.refresh} />;
  const reload = () => { void cfg.refresh(); void rep.refresh(); };
  const { limits, platform, catalog, flags, todayServerAiCalls } = cfg.data;
  return (
    <Columns layout="two" className="controls-screen">
      <Stack>
        <PowerPanel report={rep.data} onChanged={reload} />
        <FlagsPanel flags={flags} onChanged={reload} />
        <CatalogPanel catalog={catalog} onChanged={reload} />
      </Stack>
      <Stack>
        <ServicesPanel report={rep.data} onChanged={reload} />
        <LimitsPanel key={JSON.stringify(limits)} limits={limits} todayCalls={todayServerAiCalls} onChanged={reload} />
        <BannerPanel key={JSON.stringify(platform.banner)} banner={platform.banner} onChanged={reload} />
        <AppearancePanel key={JSON.stringify(platform.appearance)} appearance={platform.appearance} onChanged={reload} />
      </Stack>
    </Columns>
  );
}

function PowerPanel({ report, onChanged }: { report: Report; onChanged: () => void }) {
  const online = report.power.online;
  const toggle = async () => {
    if (await act(() => api.post("admin/power", { online: !online }), online ? "Plateforme mise hors ligne" : "Plateforme remise en ligne")) onChanged();
  };
  return (
    <Panel icon={Power} title="Alimentation" description={online ? "La plateforme répond aux utilisateurs." : report.power.message}>
      <div className="controls-power">
        <StatusBadge tone={online ? "ok" : "bad"}>{online ? "en ligne" : "hors ligne"}</StatusBadge>
        <ConfirmAction
          destructive={online}
          trigger={<Button variant={online ? "destructive" : "default"} size="sm"><Power data-icon="inline-start" /> {online ? "Mettre hors ligne" : "Remettre en ligne"}</Button>}
          title={online ? "Mettre la plateforme hors ligne ?" : "Remettre la plateforme en ligne ?"}
          description={online ? "Tous les utilisateurs verront la page de maintenance jusqu'à la remise en ligne." : "Les utilisateurs retrouveront l'accès immédiatement."}
          confirmLabel={online ? "Mettre hors ligne" : "Remettre en ligne"}
          onConfirm={toggle}
        />
      </div>
    </Panel>
  );
}

function ServicesPanel({ report, onChanged }: { report: Report; onChanged: () => void }) {
  const set = async (id: string, enabled: boolean, name: string) => {
    if (await act(() => api.post("admin/services", { service: id, enabled }), `${name} ${enabled ? "activé" : "désactivé"}`)) onChanged();
  };
  return (
    <Panel icon={Server} title="Services" description="Désactiver un service renvoie une erreur propre côté utilisateur.">
      <SettingList legend="Services">
        {report.services.map((s) => (
          <SettingRow key={s.id} htmlFor={`svc-${s.id}`} label={s.name} hint={s.desc}>
            <Switch id={`svc-${s.id}`} checked={s.enabled} onCheckedChange={(v) => void set(s.id, v, s.name)} aria-label={s.name} />
          </SettingRow>
        ))}
      </SettingList>
    </Panel>
  );
}

function FlagsPanel({ flags, onChanged }: { flags: Config["flags"]; onChanged: () => void }) {
  const set = async (id: string, enabled: boolean, name: string) => {
    if (await act(() => api.post("admin/flags", { flag: id, enabled }), `${name} ${enabled ? "activée" : "désactivée"}`)) onChanged();
  };
  return (
    <Panel icon={ToggleRight} title="Options côté client" description="Activent ou masquent des fonctions dans le navigateur des étudiants.">
      <SettingList legend="Options côté client">
        {flags.map((f) => (
          <SettingRow key={f.id} htmlFor={`flag-${f.id}`} label={f.name} hint={<>{f.desc} <span className="controls-flag__page">· {PAGE_LABELS[f.page] ?? f.page}</span></>}>
            <Switch id={`flag-${f.id}`} checked={f.enabled} onCheckedChange={(v) => void set(f.id, v, f.name)} aria-label={f.name} />
          </SettingRow>
        ))}
      </SettingList>
    </Panel>
  );
}

const LIMIT_FIELDS: { key: keyof Limits; label: string; min: number }[] = [
  { key: "runRateLimit", label: "Exécutions Java (req / fenêtre)", min: 1 },
  { key: "aiRateLimit", label: "Tuteur IA (req / fenêtre)", min: 1 },
  { key: "sqlRateLimit", label: "Requêtes SQL (req / fenêtre)", min: 5 },
  { key: "aiDailyServerCap", label: "Plafond IA serveur / jour (0 = illimité)", min: 0 },
];

function LimitsPanel({ limits, todayCalls, onChanged }: { limits: Limits; todayCalls: number; onChanged: () => void }) {
  const [draft, setDraft] = useState<Limits>(limits);
  const dirty = LIMIT_FIELDS.some((f) => draft[f.key] !== limits[f.key]);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await act(() => api.post("admin/limits", draft), "Limites enregistrées")) onChanged();
  };
  return (
    <Panel icon={Gauge} title="Limites de débit" description={`${fmtNumber(todayCalls)} appels IA serveur aujourd'hui`}>
      <form className="stack" onSubmit={save}>
        <FieldGrid>
          {LIMIT_FIELDS.map((f) => (
            <Field key={f.key} htmlFor={`lim-${f.key}`} label={f.label}>
              <Input id={`lim-${f.key}`} type="number" inputMode="numeric" min={f.min} value={draft[f.key]} onChange={(e) => setDraft({ ...draft, [f.key]: Number(e.target.value) })} />
            </Field>
          ))}
        </FieldGrid>
        <FormActions><Button type="submit" size="sm" disabled={!dirty}><Save data-icon="inline-start" /> Enregistrer</Button></FormActions>
      </form>
    </Panel>
  );
}

const LEVELS = { info: "Information", warn: "Avertissement", danger: "Critique" };

function BannerPanel({ banner, onChanged }: { banner: Banner; onChanged: () => void }) {
  const [draft, setDraft] = useState<Banner>(banner);
  const dirty = JSON.stringify(draft) !== JSON.stringify(banner);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await act(() => api.post("admin/platform", { banner: draft }), "Bannière enregistrée")) onChanged();
  };
  return (
    <Panel icon={Megaphone} title="Bannière d'annonce" description="Affichée en haut de toutes les pages publiques.">
      <form className="stack" onSubmit={save}>
        <SettingList legend="Bannière">
          <SettingRow htmlFor="banner-on" label="Afficher la bannière">
            <Switch id="banner-on" aria-label="Afficher la bannière" checked={draft.enabled} onCheckedChange={(v) => setDraft({ ...draft, enabled: v })} />
          </SettingRow>
        </SettingList>
        <Field htmlFor="banner-level" label="Niveau">
          <Select value={draft.level} onValueChange={(v) => setDraft({ ...draft, level: String(v) })} items={LEVELS}>
            <SelectTrigger id="banner-level" className="controls-full"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(LEVELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <Field htmlFor="banner-text" label="Message"><Input id="banner-text" maxLength={260} value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} /></Field>
        <FieldGrid>
          <Field htmlFor="banner-url" label="Lien (facultatif)"><Input id="banner-url" type="url" value={draft.linkUrl} onChange={(e) => setDraft({ ...draft, linkUrl: e.target.value })} /></Field>
          <Field htmlFor="banner-label" label="Libellé du lien"><Input id="banner-label" maxLength={48} value={draft.linkLabel} onChange={(e) => setDraft({ ...draft, linkLabel: e.target.value })} /></Field>
        </FieldGrid>
        <FormActions><Button type="submit" size="sm" disabled={!dirty}><Save data-icon="inline-start" /> Enregistrer</Button></FormActions>
      </form>
    </Panel>
  );
}

const PALETTES = ["daylight", "cahier", "sage", "mist", "blush", "chalk", "honey", "lilac", "coral", "orchid", "latte", "mint", "cyberlight", "sunset", "obsidian", "carbon", "roast", "forest", "midnight", "dusk", "solar", "wine", "lagoon", "ember", "synthwave", "matcha", "cyber", "nordic"];
const MONO_FONTS = ["ibm-plex", "source-code", "fira-code", "jetbrains", "basically-a-mono", "intel-one-mono"];
const RADII = ["sharp", "compact", "soft", "round", "xl"];
const asItems = (list: string[]) => Object.fromEntries(list.map((v) => [v, v]));

function AppearancePanel({ appearance, onChanged }: { appearance: Appearance; onChanged: () => void }) {
  const [draft, setDraft] = useState(appearance);
  const dirty = JSON.stringify(draft) !== JSON.stringify(appearance);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await act(() => api.post("admin/platform", { appearance: draft }), "Apparence enregistrée")) onChanged();
  };
  const pick = (label: string, id: string, list: string[], key: "defaultPalette" | "defaultMonoFont" | "defaultRadius") => (
    <Field htmlFor={id} label={label}>
      <Select value={draft[key]} onValueChange={(v) => setDraft({ ...draft, [key]: String(v) })} items={asItems(list)}>
        <SelectTrigger id={id} className="controls-full"><SelectValue /></SelectTrigger>
        <SelectContent>{list.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
      </Select>
    </Field>
  );
  return (
    <Panel icon={Palette} title="Apparence par défaut" description="Ce que voient les nouveaux étudiants au premier chargement.">
      <form className="stack" onSubmit={save}>
        <FieldGrid columns={3}>
          {pick("Palette", "ap-palette", PALETTES, "defaultPalette")}
          {pick("Police de code", "ap-mono", MONO_FONTS, "defaultMonoFont")}
          {pick("Arrondis", "ap-radius", RADII, "defaultRadius")}
        </FieldGrid>
        <SettingList legend="Application">
          <SettingRow htmlFor="ap-enforce" label="Imposer à tous" hint="Ignore les choix personnels des étudiants.">
            <Switch id="ap-enforce" aria-label="Imposer l'apparence à tous" checked={draft.enforceGlobal} onCheckedChange={(v) => setDraft({ ...draft, enforceGlobal: v })} />
          </SettingRow>
        </SettingList>
        <FormActions><Button type="submit" size="sm" disabled={!dirty}><Save data-icon="inline-start" /> Enregistrer</Button></FormActions>
      </form>
    </Panel>
  );
}

const STATUS_ITEMS = { default: "Par défaut", active: "Actif", soon: "Bientôt", hidden: "Masqué" };

function CatalogPanel({ catalog, onChanged }: { catalog: CatalogEntry[]; onChanged: () => void }) {
  const set = async (c: CatalogEntry, status: string) => {
    if (await act(() => api.post("admin/platform", { catalog: { [c.id]: status } }), `${c.title} : ${STATUS_ITEMS[status as keyof typeof STATUS_ITEMS] ?? status}`)) onChanged();
  };
  return (
    <Panel icon={LayoutGrid} title="Catalogue des cours" description="Visibilité de chaque cours sur la page d'accueil.">
      <SettingList legend="Catalogue">
        {catalog.map((c) => (
          <SettingRow key={c.id} htmlFor={`cat-${c.id}`} label={c.title} hint={`Défaut : ${STATUS_ITEMS[c.defaultStatus as keyof typeof STATUS_ITEMS] ?? c.defaultStatus}`}>
            <span className="controls-catalog__status">
              {c.overridden ? <StatusBadge tone="info">modifié</StatusBadge> : null}
              <Select value={c.overridden ? c.effectiveStatus : "default"} onValueChange={(v) => void set(c, String(v))} items={STATUS_ITEMS}>
                <SelectTrigger id={`cat-${c.id}`} size="sm" className="controls-catalog__select"><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(STATUS_ITEMS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
              </Select>
            </span>
          </SettingRow>
        ))}
      </SettingList>
    </Panel>
  );
}
