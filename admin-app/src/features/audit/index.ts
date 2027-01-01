import { ScrollText } from "lucide-react";
import { lazyScreen, type FeatureDef } from "@/core/feature";

export const auditFeature: FeatureDef = {
  id: "audit",
  permission: "audit",
  title: "Journal d'audit",
  description: "Qui a changé quoi, et quand : blocages, réglages, suppressions.",
  icon: ScrollText,
  filters: ["date"],
  ...lazyScreen(() => import("./screen")),
  prefetch: ["admin/audit"],
  keywords: ["journal", "historique"],
};
