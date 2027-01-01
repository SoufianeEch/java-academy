"use client";

import { Suspense } from "react";
import { LoadingBlock } from "@/components/console/states";
import { PageHeader } from "@/components/console/page-header";
import { getFeature } from "@/features/registry";

/** Renders a registered feature inside the shell: header + lazily loaded screen. */
export function FeatureHost({ id }: { id: string }) {
  const def = getFeature(id);
  if (!def) return null;
  const Screen = def.Screen;
  return (
    <div className="space-y-5">
      <PageHeader title={def.title} description={def.description} />
      <Suspense fallback={<LoadingBlock rows={5} />}>
        <Screen />
      </Suspense>
    </div>
  );
}
