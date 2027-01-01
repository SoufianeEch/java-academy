"use client";

import { useMemo, useState } from "react";
import { Ban, Download, Star, Trash2 } from "lucide-react";
import { ConfirmAction } from "@/components/console/confirm-action";
import { DataTable, type Column } from "@/components/console/data-table";
import { DetailSheet, Field } from "@/components/console/detail-sheet";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/console/states";
import { StatusBadge } from "@/components/console/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/core/api";
import { downloadCsv } from "@/core/csv";
import { fmtDateTime, fmtNumber } from "@/core/format";
import { CATEGORY_LABELS, COURSE_LABELS, label } from "@/core/labels";
import { act } from "@/core/notify";
import { useApi } from "@/core/use-api";
import { useUrlState } from "@/core/url-state";
import type { Review, ReviewsResponse } from "./types";

const ALL = "all";
const courseItems = { [ALL]: "Tous les cours", "java-avance": "Java Avancé", "base-de-donnees": "Bases de données", "coo-uml": "COO en UML", "recherche-operationnelle": "Recherche opérationnelle", general: "Général" };
const ratingItems = { [ALL]: "Toutes les notes", "5": "5 étoiles", "4": "4 étoiles", "3": "3 étoiles", "2": "2 étoiles", "1": "1 étoile" };

export default function ReviewsScreen() {
  const { data, error, loading, refresh } = useApi<ReviewsResponse>("admin/reviews", { refreshMs: 30000 });
  const [query, setQuery] = useUrlState("q", "", 250);
  const [course, setCourse] = useUrlState("course", ALL);
  const [rating, setRating] = useUrlState("rating", ALL);
  const [openId, setOpenId] = useState<string | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.reviews ?? []).filter((r) => {
      if (course !== ALL && r.course !== course && !(course === "java-avance" && r.course === "java-academy")) return false;
      if (rating !== ALL && String(r.rating) !== rating) return false;
      return !q || `${r.message} ${r.email} ${r.author}`.toLowerCase().includes(q);
    });
  }, [data, query, course, rating]);

  const open = data?.reviews.find((r) => r.id === openId);

  if (loading) return <LoadingBlock rows={6} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Avis indisponibles."} onRetry={refresh} />;

  const remove = async (id: string) => {
    if (await act(() => api.del(`admin/reviews/${encodeURIComponent(id)}`), "Avis supprimé")) {
      setOpenId(null);
      void refresh();
    }
  };
  const block = async (email: string) => {
    if (await act(() => api.post("admin/block", { type: "email", value: email, reason: "Avis abusif" }), `${email} bloqué`)) void refresh();
  };
  const exportCsv = () =>
    downloadCsv(`avis-${new Date().toISOString().slice(0, 10)}.csv`, ["Date", "Note", "Cours", "Catégorie", "E-mail", "Message"],
      rows.map((r) => [r.created_at, r.rating, label(COURSE_LABELS, r.course), label(CATEGORY_LABELS, r.category), r.email, r.message]));

  const columns: Column<Review>[] = [
    { id: "rating", header: "Note", sortValue: (r) => r.rating, className: "w-16", cell: (r) => (
      <span className="tabular inline-flex items-center gap-1 font-medium">{r.rating}<Star className="size-3.5 fill-current text-warning" aria-hidden /></span>
    ) },
    { id: "message", header: "Message", className: "max-w-0 w-full", cell: (r) => (
      <div className="flex items-center gap-2">
        <span className="truncate">{r.message}</span>
        {r.blockedEmail ? <StatusBadge tone="bad" className="shrink-0">Bloqué</StatusBadge> : null}
      </div>
    ) },
    { id: "course", header: "Cours", sortValue: (r) => label(COURSE_LABELS, r.course), className: "hidden whitespace-nowrap @3xl/main:table-cell", cell: (r) => label(COURSE_LABELS, r.course) },
    { id: "category", header: "Catégorie", sortValue: (r) => label(CATEGORY_LABELS, r.category), className: "hidden @5xl/main:table-cell", cell: (r) => <StatusBadge>{label(CATEGORY_LABELS, r.category)}</StatusBadge> },
    { id: "author", header: "Auteur", sortValue: (r) => r.email, className: "hidden max-w-48 truncate @4xl/main:table-cell", cell: (r) => r.email || r.author || "–" },
    { id: "date", header: "Date", sortValue: (r) => Date.parse(r.created_at), className: "tabular whitespace-nowrap text-muted-foreground", cell: (r) => fmtDateTime(r.created_at) },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input className="w-full @xl/main:w-72" placeholder="Rechercher un message ou un e-mail" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Select value={course} onValueChange={(v) => setCourse(String(v))} items={courseItems}>
          <SelectTrigger className="w-48" aria-label="Filtrer par cours"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(courseItems).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={rating} onValueChange={(v) => setRating(String(v))} items={ratingItems}>
          <SelectTrigger className="w-40" aria-label="Filtrer par note"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(ratingItems).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
        </Select>
        <div className="ml-auto flex items-center gap-3 text-sm text-muted-foreground">
          <span className="tabular">{fmtNumber(rows.length)} sur {fmtNumber(data.count)}</span>
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={!rows.length}><Download data-icon="inline-start" /> CSV</Button>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="Aucun avis" hint="Aucun avis ne correspond à ces filtres." />
      ) : (
        <DataTable label="Avis" rows={rows} columns={columns} rowKey={(r) => r.id} initialSort={{ id: "date", dir: "desc" }} onRowClick={(r) => setOpenId(r.id)} />
      )}

      <DetailSheet
        open={!!open}
        onOpenChange={(o) => !o && setOpenId(null)}
        title={open ? `${open.rating} / 5 · ${label(COURSE_LABELS, open.course)}` : ""}
        description={open ? fmtDateTime(open.created_at) : undefined}
        footer={open ? (
          <div className="flex w-full justify-between gap-2">
            {open.email && !open.blockedEmail ? (
              <ConfirmAction
                trigger={<Button variant="outline" size="sm"><Ban data-icon="inline-start" /> Bloquer l&apos;auteur</Button>}
                title="Bloquer cet auteur ?"
                description={`${open.email} ne pourra plus publier d'avis ni se connecter.`}
                confirmLabel="Bloquer"
                onConfirm={() => block(open.email)}
              />
            ) : <span />}
            <ConfirmAction
              trigger={<Button variant="destructive" size="sm"><Trash2 data-icon="inline-start" /> Supprimer</Button>}
              title="Supprimer cet avis ?"
              description="Cette action est définitive."
              confirmLabel="Supprimer"
              onConfirm={() => remove(open.id)}
            />
          </div>
        ) : null}
      >
        {open ? (
          <>
            <p className="whitespace-pre-wrap rounded-lg bg-muted p-3">{open.message}</p>
            <dl className="space-y-2">
              <Field label="Catégorie">{label(CATEGORY_LABELS, open.category)}</Field>
              <Field label="Auteur">{open.email || open.author || "–"} <span className="text-muted-foreground">({open.user_type === "verified" ? "vérifié" : "invité"})</span></Field>
              <Field label="Page">{open.page_url || "–"}</Field>
              <Field label="Empreinte IP"><span className="font-mono text-xs">{open.ip_hash}</span></Field>
              <Field label="Signaux">
                <span className="flex gap-1">
                  {open.blockedEmail ? <StatusBadge tone="bad">E-mail bloqué</StatusBadge> : null}
                  {open.blockedIp ? <StatusBadge tone="bad">IP bloquée</StatusBadge> : null}
                  {!open.blockedEmail && !open.blockedIp ? "Aucun" : null}
                </span>
              </Field>
            </dl>
          </>
        ) : null}
      </DetailSheet>
    </div>
  );
}
