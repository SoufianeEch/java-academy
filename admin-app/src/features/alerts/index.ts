import { BellRing } from "lucide-react";
import { lazyScreen, type FeatureDef } from "@/core/feature";

export const alertsFeature: FeatureDef = {
  id: "alerts",
  permission: "manage_alerts",
  title: "Alertes",
  description: "Alertes actives, seuils de déclenchement et notification par webhook.",
  icon: BellRing,
  ...lazyScreen(() => import("./screen")),
  prefetch: ["admin/alerts"],
  keywords: ["webhook", "seuils", "notification"],
};
