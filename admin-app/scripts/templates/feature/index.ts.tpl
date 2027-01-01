import { lazy } from "react";
import { Box } from "lucide-react";
import type { FeatureDef } from "@/core/feature";

/** The ONLY file other parts of the app may import from this feature. */
export const __camel__Feature: FeatureDef = {
  id: "__id__",
  title: "__Title__",
  description: "Décrivez ici ce que l'écran permet de faire.",
  icon: Box,
  Screen: lazy(() => import("./screen")),
};
