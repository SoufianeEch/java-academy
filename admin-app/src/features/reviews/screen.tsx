"use client";

import { useMemo, useState } from "react";
import { Ban, RefreshCw, Star, Trash2 } from "lucide-react";
import { ConfirmAction } from "@/components/console/confirm-action";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/console/states";
import { StatusBadge } from "@/components/console/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/core/api";
import { fmtDateTime, fmtNumber } from "@/core/format";
import { CATEGORY_LABELS, COURSE_LABELS, label } from "@/core/labels";
import { act } from "@/core/notify";
import { useApi } from "@/core/use-api";
import type { ReviewsResponse } from "./types";

const ALL = "all";
const courseItems = { [ALL]: "Tous les cours", "java-avance": "Java Avancé", "base-de-donnees": "Bases de données", "coo-uml": "COO en UML", "recherche-operationnelle": "Recherche opérationnelle", general: "Général" };
const ratingItems = { [ALL]: "Toutes les notes", "5": "5 étoiles", "4": "4 étoiles", "3": "3 étoiles", "2": "2 étoiles", "1": "1 étoile" };

export default function ReviewsScreen() {
  const { data, error, loading, refreshing, refresh } = useApi<ReviewsResponse>("admin/reviews", { refreshMs: 30000 });
  const [query, setQuery] = useState("");
  const [course, setCourse] = useState(ALL);
  const [rating, setRating] = useState(ALL);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.reviews ?? []).filter((r) => {
      if (course !== ALL && r.course !== course && !(course === "java-avance" && r.course === "java-academy")) return false;
      if (rating !== ALL && String(r.rating) !== rating) return false;
      return !q || `${r.message} ${r.email} ${r.author}`.toLowerCase().includes(q);
    });
  }, [data, query, course, rating]);

  if (loading) return <LoadingBlock rows={6} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Avis indisponibles."} onRetry={refresh} />;

  async function remove(id: string) {
    if (await act(() => api.del(`admin/reviews/${encodeURIComponent(id)}`), "Avis supprimé")) void refresh();
  }
  async function block(email: string) {
    if (await act(() => api.post("admin/block", { type: "email", value: email, reason: "Avis abusif" }), `${email} bloqué`)) void refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input className="w-full sm:w-72" placeholder="Rechercher un message ou un e-mail" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Select value={course} onValueChange={(v) => setCourse(String(v))} items={courseItems}>
          <SelectTrigger className="w-52" aria-label="Filtrer par cours"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(courseItems).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={rating} onValueChange={(v) => setRating(String(v))} items={ratingItems}>
          <SelectTrigger className="w-44" aria-label="Filtrer par note"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(ratingItems).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
        </Select>
        <div className="ml-auto flex items-center gap-3 text-sm text-muted-foreground">
          <span className="tabular">{fmtNumber(rows.length)} sur {fmtNumber(data.count)}</span>
          <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={refreshing}>
            <RefreshCw data-icon="inline-start" className={refreshing ? "animate-spin" : undefined} /> Actualiser
          </Button>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="Aucun avis" hint="Aucun avis ne correspond à ces filtres." />
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">Note</TableHead>
                <TableHead>Message</TableHead>
                <TableHead className="hidden md:table-cell">Cours</TableHead>
                <TableHead className="hidden lg:table-cell">Auteur</TableHead>
                <TableHead className="hidden xl:table-cell">Date</TableHead>
                <TableHead className="w-24 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <span className="tabular inline-flex items-center gap-1 font-medium">{r.rating}<Star className="size-3.5 fill-current text-warning" aria-hidden /></span>
                  </TableCell>
                  <TableCell className="max-w-md whitespace-normal">
                    <p className="line-clamp-3">{r.message}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <StatusBadge tone="neutral">{label(CATEGORY_LABELS, r.category)}</StatusBadge>
                      {r.blockedEmail ? <StatusBadge tone="bad">E-mail bloqué</StatusBadge> : null}
                      {r.blockedIp ? <StatusBadge tone="bad">IP bloquée</StatusBadge> : null}
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{label(COURSE_LABELS, r.course)}</TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <div className="truncate">{r.email || r.author || "–"}</div>
                    <div className="text-xs text-muted-foreground">{r.user_type === "verified" ? "vérifié" : "invité"}</div>
                  </TableCell>
                  <TableCell className="tabular hidden text-muted-foreground xl:table-cell">{fmtDateTime(r.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {r.email && !r.blockedEmail ? (
                        <ConfirmAction
                          trigger={<Button variant="ghost" size="icon-sm" aria-label={`Bloquer ${r.email}`}><Ban /></Button>}
                          title="Bloquer cet auteur ?"
                          description={`${r.email} ne pourra plus publier d'avis ni se connecter.`}
                          confirmLabel="Bloquer"
                          onConfirm={() => block(r.email)}
                        />
                      ) : null}
                      <ConfirmAction
                        trigger={<Button variant="ghost" size="icon-sm" aria-label="Supprimer l'avis"><Trash2 /></Button>}
                        title="Supprimer cet avis ?"
                        description="Cette action est définitive."
                        confirmLabel="Supprimer"
                        onConfirm={() => remove(r.id)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
