import { lazy } from "react";
import { ScrollText } from "lucide-react";
import type { FeatureDef } from "@/core/feature";

export const auditFeature: FeatureDef = {
  id: "audit",
  permission: "audit",
  title: "Journal d'audit",
  description: "Qui a changé quoi, et quand : blocages, réglages, suppressions.",
  icon: ScrollText,
  Screen: lazy(() => import("./screen")),
};
