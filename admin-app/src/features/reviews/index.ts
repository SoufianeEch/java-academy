import { lazy } from "react";
import { MessageSquareText } from "lucide-react";
import type { FeatureDef } from "@/core/feature";

export const reviewsFeature: FeatureDef = {
  id: "reviews",
  permission: "reviews",
  title: "Avis",
  description: "Les retours des étudiants : filtrer, modérer, supprimer ou bloquer un auteur.",
  icon: MessageSquareText,
  Screen: lazy(() => import("./screen")),
};
