import { Activity } from "lucide-react";
import { lazyScreen, type FeatureDef } from "@/core/feature";

export const trafficFeature: FeatureDef = {
  id: "traffic",
  permission: "monitoring",
  title: "Trafic",
  description: "Requêtes, visiteurs, statuts, routes et géographie sur la période choisie.",
  icon: Activity,
  filters: ["date", "country", "page", "userType"],
  ...lazyScreen(() => import("./screen")),
  prefetch: ["admin/analytics", "admin/traffic"],
  keywords: ["supervision", "visiteurs", "requêtes", "pays", "villes", "routes"],
};
