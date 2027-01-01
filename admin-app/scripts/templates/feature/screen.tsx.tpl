"use client";

import { EmptyState, ErrorState, LoadingBlock } from "@/components/console/states";
import { useApi } from "@/core/use-api";
import type { __Pascal__Response } from "./types";

export default function __Pascal__Screen() {
  const { data, error, loading, refresh } = useApi<__Pascal__Response>("admin/overview");
  if (loading) return <LoadingBlock />;
  if (error || !data) return <ErrorState message={error?.message ?? "Données indisponibles."} onRetry={refresh} />;
  return <EmptyState title="__Title__" hint="Écran créé depuis le modèle. Remplacez ce contenu." />;
}
