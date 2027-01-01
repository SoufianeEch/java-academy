import { HardDrive } from "lucide-react";
import { lazyScreen, type FeatureDef } from "@/core/feature";

export const systemFeature: FeatureDef = {
  id: "system",
  permission: "maintenance",
  title: "Système",
  description: "Sauvegarde complète, maintenance de la base et redémarrage du serveur.",
  icon: HardDrive,
  ...lazyScreen(() => import("./screen")),
  keywords: ["sauvegarde", "backup", "redémarrer", "wal", "cache", "maintenance"],
};
