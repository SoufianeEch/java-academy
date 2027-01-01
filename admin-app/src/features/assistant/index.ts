import { Bot } from "lucide-react";
import { lazyScreen, type FeatureDef } from "@/core/feature";

export const assistantFeature: FeatureDef = {
  id: "ai",
  permission: "ai",
  title: "Assistant IA",
  description: "Interroge les données live de la plateforme et propose des actions à confirmer.",
  icon: Bot,
  ...lazyScreen(() => import("./screen")),
  keywords: ["assistant", "question", "diagnostic", "groq", "chat"],
};
