import { lazy } from "react";
import { LayoutDashboard } from "lucide-react";
import type { FeatureDef } from "@/core/feature";

/** The ONLY file other parts of the app may import from this feature. */
export const overviewFeature: FeatureDef = {
  id: "overview",
  permission: "overview",
  title: "Vue d'ensemble",
  description: "L'état de la plateforme en un coup d'œil : trafic, avis, utilisateurs et santé des services.",
  icon: LayoutDashboard,
  Screen: lazy(() => import("./screen")),
};
