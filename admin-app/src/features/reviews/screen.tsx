"use client";

import { useMemo, useState } from "react";
import { Ban, Download, Star, Trash2 } from "lucide-react";
import { ConfirmAction } from "@/blocks/confirm-action";
import { DataTable, type Column } from "@/blocks/data-table";
import { DetailActions, DetailField, DetailFields, DetailSheet } from "@/blocks/detail-sheet";
import { Stack, Toolbar } from "@/blocks/layout";
import { SearchField } from "@/blocks/search-field";
import { EmptyState, ErrorState, LoadingBlock } from "@/blocks/states";
import { StatusBadge } from "@/blocks/status-badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/core/api";
import { downloadCsv } from "@/core/csv";
import { inDateSpan, useFilters } from "@/core/filters";
import { fmtDateTime, fmtNumber } from "@/core/format";
import { CATEGORY_LABELS, COURSE_LABELS, label } from "@/core/labels";
import { act } from "@/core/notify";
import { useApi } from "@/core/use-api";
import { useUrlState } from "@/core/url-state";
import type { Review, ReviewsResponse } from "./types";
import "./reviews.css";

const ALL = "all";
const COURSES = { [ALL]: "Tous les cours", "java-avance": "Java Avancé", "base-de-donnees": "Bases de données", "coo-uml": "COO en UML", "recherche-operationnelle": "Recherche opérationnelle", general: "Général" };
const RATINGS = { [ALL]: "Toutes les notes", "5": "5 étoiles", "4": "4 étoiles", "3": "3 étoiles", "2": "2 étoiles", "1": "1 étoile" };

export default function ReviewsScreen() {
  const { dates } = useFilters();
  const { data, error, loading, refresh } = useApi<ReviewsResponse>("admin/reviews", { refreshMs: 30000 });
  const [query, setQuery] = useUrlState("q", "", 250);
  const [course, setCourse] = useUrlState("course", ALL);
  const [rating, setRating] = useUrlState("rating", ALL);
  const [openId, setOpenId] = useState<string | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.reviews ?? []).filter((r) => {
      if (!inDateSpan(r.created_at, dates)) return false;
      if (course !== ALL && r.course !== course && !(course === "java-avance" && r.course === "java-academy")) return false;
      if (rating !== ALL && String(r.rating) !== rating) return false;
      return !q || `${r.message} ${r.email} ${r.author}`.toLowerCase().includes(q);
    });
  }, [data, query, course, rating, dates]);
  const open = data?.reviews.find((r) => r.id === openId);

  if (loading) return <LoadingBlock rows={6} />;
  if (error || !data) return <ErrorState message={error?.message ?? "Avis indisponibles."} onRetry={refresh} />;

  const remove = async (id: string) => {
    if (await act(() => api.del(`admin/reviews/${encodeURIComponent(id)}`), "Avis supprimé")) { setOpenId(null); void refresh(); }
  };
  const block = async (email: string) => {
    if (await act(() => api.post("admin/block", { type: "email", value: email, reason: "Avis abusif" }), `${email} bloqué`)) void refresh();
  };
  const exportCsv = () => downloadCsv(`avis-${new Date().toISOString().slice(0, 10)}.csv`, ["Date", "Note", "Cours", "Catégorie", "E-mail", "Message"],
    rows.map((r) => [r.created_at, r.rating, label(COURSE_LABELS, r.course), label(CATEGORY_LABELS, r.category), r.email, r.message]));

  const columns: Column<Review>[] = [
    { id: "rating", header: "Note", sortValue: (r) => r.rating, cell: (r) => <span className="reviews-rating">{r.rating}<Star className="reviews-rating__star" aria-hidden /></span> },
    { id: "message", header: "Message", grow: true, cell: (r) => (
      <span className="reviews-message"><span className="reviews-message__text">{r.message}</span>{r.blockedEmail ? <StatusBadge tone="bad">Bloqué</StatusBadge> : null}</span>
    ) },
    { id: "course", header: "Cours", sortValue: (r) => label(COURSE_LABELS, r.course), hideBelow: "lg", nowrap: true, cell: (r) => label(COURSE_LABELS, r.course) },
    { id: "category", header: "Catégorie", sortValue: (r) => label(CATEGORY_LABELS, r.category), hideBelow: "2xl", cell: (r) => <StatusBadge>{label(CATEGORY_LABELS, r.category)}</StatusBadge> },
    { id: "author", header: "Auteur", sortValue: (r) => r.email, hideBelow: "xl", muted: true, cell: (r) => r.email || r.author || "–" },
    { id: "date", header: "Date", sortValue: (r) => Date.parse(r.created_at), nowrap: true, muted: true, cell: (r) => fmtDateTime(r.created_at) },
  ];

  return (
    <Stack className="reviews-screen">
      <Toolbar summary={<><span className="toolbar__count">{fmtNumber(rows.length)} sur {fmtNumber(data.count)}</span><Button variant="outline" size="sm" onClick={exportCsv} disabled={!rows.length}><Download data-icon="inline-start" /> CSV</Button></>}>
        <SearchField placeholder="Rechercher un message ou un e-mail" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Select value={course} onValueChange={(v) => setCourse(String(v))} items={COURSES}>
          <SelectTrigger className="reviews-filter--course" aria-label="Filtrer par cours"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(COURSES).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={rating} onValueChange={(v) => setRating(String(v))} items={RATINGS}>
          <SelectTrigger className="reviews-filter--rating" aria-label="Filtrer par note"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(RATINGS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
        </Select>
      </Toolbar>

      {rows.length === 0 ? <EmptyState title="Aucun avis" hint="Aucun avis ne correspond à ces filtres et à cette période." />
        : <DataTable label="Avis" rows={rows} columns={columns} rowKey={(r) => r.id} initialSort={{ id: "date", dir: "desc" }} onRowClick={(r) => setOpenId(r.id)} />}

      <DetailSheet
        open={!!open}
        onOpenChange={(o) => !o && setOpenId(null)}
        title={open ? `${open.rating} / 5 · ${label(COURSE_LABELS, open.course)}` : ""}
        description={open ? fmtDateTime(open.created_at) : undefined}
        footer={open ? (
          <DetailActions>
            {open.email && !open.blockedEmail ? (
              <ConfirmAction trigger={<Button variant="outline" size="sm"><Ban data-icon="inline-start" /> Bloquer l&apos;auteur</Button>}
                title="Bloquer cet auteur ?" description={`${open.email} ne pourra plus publier d'avis ni se connecter.`} confirmLabel="Bloquer" onConfirm={() => block(open.email)} />
            ) : <span />}
            <ConfirmAction trigger={<Button variant="destructive" size="sm"><Trash2 data-icon="inline-start" /> Supprimer</Button>}
              title="Supprimer cet avis ?" description="Cette action est définitive." confirmLabel="Supprimer" onConfirm={() => remove(open.id)} />
          </DetailActions>
        ) : null}
      >
        {open ? (
          <>
            <blockquote className="detail-sheet__quote">{open.message}</blockquote>
            <DetailFields>
              <DetailField label="Catégorie">{label(CATEGORY_LABELS, open.category)}</DetailField>
              <DetailField label="Auteur">{open.email || open.author || "–"} ({open.user_type === "verified" ? "vérifié" : "invité"})</DetailField>
              <DetailField label="Page">{open.page_url || "–"}</DetailField>
              <DetailField label="Empreinte IP"><span className="code-value">{open.ip_hash}</span></DetailField>
              <DetailField label="Signaux">
                <span className="reviews-signals">
                  {open.blockedEmail ? <StatusBadge tone="bad">E-mail bloqué</StatusBadge> : null}
                  {open.blockedIp ? <StatusBadge tone="bad">IP bloquée</StatusBadge> : null}
                  {!open.blockedEmail && !open.blockedIp ? "Aucun" : null}
                </span>
              </DetailField>
            </DetailFields>
          </>
        ) : null}
      </DetailSheet>
    </Stack>
  );
}
