import { lazy } from "react";
import { SlidersHorizontal } from "lucide-react";
import type { FeatureDef } from "@/core/feature";

export const controlsFeature: FeatureDef = {
  id: "controls",
  permission: "controls",
  title: "Contrôles",
  description: "Alimentation, services, options côté client, limites de débit et bannière d'annonce.",
  icon: SlidersHorizontal,
  Screen: lazy(() => import("./screen")),
};
