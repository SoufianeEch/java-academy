"use client";

import { Box } from "lucide-react";
import { Stack } from "@/blocks/layout";
import { Panel } from "@/blocks/panel";
import { EmptyState, ErrorState, LoadingBlock } from "@/blocks/states";
import { useApi } from "@/core/use-api";
import type { __Pascal__Response } from "./types";
import "./__id__.css";

export default function __Pascal__Screen() {
  const { data, error, loading, refresh } = useApi<__Pascal__Response>("admin/overview");
  if (loading) return <LoadingBlock />;
  if (error || !data) return <ErrorState message={error?.message ?? "Données indisponibles."} onRetry={refresh} />;
  return (
    <Stack className="__id__-screen">
      <Panel icon={Box} title="__Title__">
        <EmptyState title="Écran créé depuis le modèle" hint="Composez-le avec les blocs de docs/BLOCKS.md." />
      </Panel>
    </Stack>
  );
}
