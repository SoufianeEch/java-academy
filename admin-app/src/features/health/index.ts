import { HeartPulse } from "lucide-react";
import { lazyScreen, type FeatureDef } from "@/core/feature";

export const healthFeature: FeatureDef = {
  id: "health",
  permission: "monitoring",
  title: "Santé",
  description: "Latences et erreurs par point d'accès, ressources du serveur et journal des erreurs.",
  icon: HeartPulse,
  ...lazyScreen(() => import("./screen")),
  prefetch: ["admin/health-matrix?hours=24", "admin/server-report"],
  keywords: ["latence", "p95", "erreurs", "crash", "serveur", "mémoire", "endpoints"],
};
