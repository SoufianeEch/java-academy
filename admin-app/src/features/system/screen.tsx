"use client";

import { useState } from "react";
import { Database, DatabaseBackup, Download, Eraser, PackageMinus, RotateCw, Trash2, Wrench } from "lucide-react";
import { ConfirmAction } from "@/blocks/confirm-action";
import { Columns, Stack } from "@/blocks/layout";
import { Panel } from "@/blocks/panel";
import { SettingList } from "@/blocks/setting-row";
import { Button } from "@/components/ui/button";
import { api } from "@/core/api";
import { act } from "@/core/notify";
import "./system.css";

type Action = { id: string; title: string; desc: string; icon: React.ReactNode; confirm?: string };

const MAINTENANCE: Action[] = [
  { id: "checkpoint_wal", title: "Compacter la base analytique", desc: "Reporte le journal WAL dans le fichier principal et libère de la place.", icon: <Database aria-hidden /> },
  { id: "prune_raw", title: "Purger les données brutes anciennes", desc: "Supprime les événements détaillés anciens en conservant les agrégats journaliers.", icon: <Eraser aria-hidden />, confirm: "Les événements détaillés anciens seront supprimés. Les totaux journaliers sont conservés." },
  { id: "clear_errors", title: "Vider le journal d'erreurs", desc: "Efface les erreurs serveur enregistrées (les alertes qui en dépendent se réinitialisent).", icon: <Trash2 aria-hidden />, confirm: "Le journal d'erreurs sera vidé définitivement." },
  { id: "clear_gui_cache", title: "Vider le cache des JAR Swing", desc: "Supprime les archives compilées du bac à sable Swing ; elles seront recréées à la demande.", icon: <PackageMinus aria-hidden /> },
];

export default function SystemScreen() {
  const [busy, setBusy] = useState<string | null>(null);

  async function backup() {
    setBusy("backup");
    await act(async () => {
      const res = await fetch("/api/proxy/admin/backup", { cache: "no-store" });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? `Erreur ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `learn-academy-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "Sauvegarde téléchargée");
    setBusy(null);
  }

  async function run(a: Action) {
    setBusy(a.id);
    await act(() => api.post("admin/maintenance", { action: a.id }), `${a.title} : terminé`);
    setBusy(null);
  }

  return (
    <Columns layout="two" className="system-screen">
      <Stack>
        <Panel icon={DatabaseBackup} title="Sauvegarde complète" description="Avis, utilisateurs, blocages, réglages, limites, statistiques et journal récent dans un fichier JSON.">
          <Button size="sm" onClick={() => void backup()} disabled={busy === "backup"}><Download data-icon="inline-start" /> {busy === "backup" ? "Préparation…" : "Télécharger la sauvegarde"}</Button>
          <p className="system-note">Le fichier contient des données personnelles (e-mails). Conservez-le en lieu sûr.</p>
        </Panel>
        <Panel icon={RotateCw} title="Redémarrage" description="Relance le processus serveur. Les utilisateurs perdent leur connexion quelques secondes.">
          <ConfirmAction
            trigger={<Button variant="destructive" size="sm"><RotateCw data-icon="inline-start" /> Redémarrer le serveur</Button>}
            title="Redémarrer le serveur ?"
            description="Le service sera indisponible quelques secondes. Cette action est enregistrée dans le journal d'audit."
            confirmLabel="Redémarrer"
            onConfirm={async () => void (await act(() => api.post("admin/restart"), "Redémarrage en cours…"))}
          />
        </Panel>
      </Stack>
      <Panel icon={Wrench} title="Maintenance" description="Opérations ponctuelles sur les données du serveur.">
        <SettingList legend="Opérations de maintenance">
          {MAINTENANCE.map((a) => (
            <div key={a.id} className="setting-row">
              <div className="setting-row__text"><div className="system-task__title">{a.title}</div><div className="setting-row__hint">{a.desc}</div></div>
              <div className="setting-row__control">
                {a.confirm ? (
                  <ConfirmAction trigger={<Button variant="outline" size="sm" disabled={busy === a.id}>{a.icon}Lancer</Button>} title={`${a.title} ?`} description={a.confirm} confirmLabel="Lancer" onConfirm={() => run(a)} />
                ) : (
                  <Button variant="outline" size="sm" disabled={busy === a.id} onClick={() => void run(a)}>{a.icon}Lancer</Button>
                )}
              </div>
            </div>
          ))}
        </SettingList>
      </Panel>
    </Columns>
  );
}
