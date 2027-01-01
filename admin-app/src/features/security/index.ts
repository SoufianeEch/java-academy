import { ShieldAlert } from "lucide-react";
import { lazyScreen, type FeatureDef } from "@/core/feature";

export const securityFeature: FeatureDef = {
  id: "security",
  permission: "monitoring",
  title: "Sécurité",
  description: "IP suspectes, trafic par adresse IP avec étiquettes, et journal des connexions.",
  icon: ShieldAlert,
  filters: ["date"],
  ...lazyScreen(() => import("./screen")),
  keywords: ["ip", "suspect", "otp", "connexion", "étiquette", "bloquer ip"],
};
