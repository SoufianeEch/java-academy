import { lazy } from "react";
import { Activity } from "lucide-react";
import type { FeatureDef } from "@/core/feature";

export const monitoringFeature: FeatureDef = {
  id: "monitoring",
  permission: "monitoring",
  title: "Supervision",
  description: "Trafic et visiteurs, état du serveur et événements de sécurité.",
  icon: Activity,
  Screen: lazy(() => import("./screen")),
};
