import { Activity } from "lucide-react";
import { lazyScreen, type FeatureDef } from "@/core/feature";

export const monitoringFeature: FeatureDef = {
  id: "monitoring",
  permission: "monitoring",
  title: "Supervision",
  description: "Trafic et visiteurs, état du serveur et événements de sécurité.",
  icon: Activity,
  ...lazyScreen(() => import("./screen")),
  prefetch: ["admin/analytics", "admin/traffic", "admin/server-report", "admin/security"],
  keywords: ["trafic", "serveur", "sécurité"],
};
