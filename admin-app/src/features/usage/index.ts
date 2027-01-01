import { ChartColumn } from "lucide-react";
import { lazyScreen, type FeatureDef } from "@/core/feature";

export const usageFeature: FeatureDef = {
  id: "usage",
  permission: "features",
  title: "Utilisation",
  description: "Adoption des fonctionnalités, sujets consultés, recherches sans résultat et consommation IA.",
  icon: ChartColumn,
  filters: ["date", "page"],
  ...lazyScreen(() => import("./screen")),
  prefetch: ["admin/features", "admin/ai-usage"],
  keywords: ["statistiques", "télémétrie", "ia", "tokens", "recherches"],
};
