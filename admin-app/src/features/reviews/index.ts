import { MessageSquareText } from "lucide-react";
import { lazyScreen, type FeatureDef } from "@/core/feature";

export const reviewsFeature: FeatureDef = {
  id: "reviews",
  permission: "reviews",
  title: "Avis",
  description: "Les retours des étudiants : filtrer, modérer, supprimer ou bloquer un auteur.",
  icon: MessageSquareText,
  ...lazyScreen(() => import("./screen")),
  prefetch: ["admin/reviews"],
  keywords: ["notes", "modération", "avis"],
};
