"use client";

import { Suspense } from "react";
import { LoadingBlock } from "@/components/console/states";
import { getFeature } from "@/features/registry";

/** Renders a registered feature's screen inside the shell. The title lives in the top bar. */
export function FeatureHost({ id }: { id: string }) {
  const def = getFeature(id);
  if (!def) return null;
  const Screen = def.Screen;
  return (
    <Suspense fallback={<LoadingBlock rows={5} />}>
      <Screen />
    </Suspense>
  );
}
