"use client";

import { Suspense } from "react";
import { ScreenBoundary } from "@/blocks/screen-boundary";
import { LoadingBlock } from "@/blocks/states";
import { getFeature } from "@/features/registry";

/** Renders a registered feature's screen inside the shell. The title lives in the top bar. */
export function FeatureHost({ id }: { id: string }) {
  const def = getFeature(id);
  if (!def) return null;
  const Screen = def.Screen;
  return (
    <ScreenBoundary key={def.id} name={def.title}>
      <Suspense fallback={<LoadingBlock rows={5} />}>
        <Screen />
      </Suspense>
    </ScreenBoundary>
  );
}
