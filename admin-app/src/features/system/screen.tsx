"use client";

import { useState } from "react";
import { Database, DatabaseBackup, Download, Eraser, PackageMinus, RotateCw, Trash2, Wrench } from "lucide-react";
import { ConfirmAction } from "@/components/console/confirm-action";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/core/api";
import { act } from "@/core/notify";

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
    <div className="columns-2">
      <div className="stack">
        <Card size="sm">
          <CardHeader><CardTitle className="card-title-row"><DatabaseBackup className="title-icon" aria-hidden /> Sauvegarde complète</CardTitle><CardDescription>Avis, utilisateurs, blocages, réglages, limites, statistiques et journal récent dans un fichier JSON.</CardDescription></CardHeader>
          <CardContent>
            <Button size="sm" onClick={() => void backup()} disabled={busy === "backup"}><Download data-icon="inline-start" /> {busy === "backup" ? "Préparation…" : "Télécharger la sauvegarde"}</Button>
            <p className="mt-2 text-xs text-muted-foreground">Le fichier contient des données personnelles (e-mails). Conservez-le en lieu sûr.</p>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader><CardTitle className="card-title-row"><RotateCw className="title-icon" aria-hidden /> Redémarrage</CardTitle><CardDescription>Relance le processus serveur. Les utilisateurs perdent leur connexion quelques secondes.</CardDescription></CardHeader>
          <CardContent>
            <ConfirmAction
              trigger={<Button variant="destructive" size="sm"><RotateCw data-icon="inline-start" /> Redémarrer le serveur</Button>}
              title="Redémarrer le serveur ?"
              description="Le service sera indisponible quelques secondes. Cette action est enregistrée dans le journal d'audit."
              confirmLabel="Redémarrer"
              onConfirm={async () => void (await act(() => api.post("admin/restart"), "Redémarrage en cours…"))}
            />
          </CardContent>
        </Card>
      </div>
      <Card size="sm">
        <CardHeader><CardTitle className="card-title-row"><Wrench className="title-icon" aria-hidden /> Maintenance</CardTitle><CardDescription>Opérations ponctuelles sur les données du serveur.</CardDescription></CardHeader>
        <CardContent className="divide-y">
          {MAINTENANCE.map((a) => (
            <div key={a.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0 text-sm"><div className="font-medium">{a.title}</div><div className="text-xs text-muted-foreground">{a.desc}</div></div>
              {a.confirm ? (
                <ConfirmAction trigger={<Button variant="outline" size="sm" disabled={busy === a.id}>{a.icon}Lancer</Button>} title={`${a.title} ?`} description={a.confirm} confirmLabel="Lancer" onConfirm={() => run(a)} />
              ) : (
                <Button variant="outline" size="sm" disabled={busy === a.id} onClick={() => void run(a)}>{a.icon}Lancer</Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
