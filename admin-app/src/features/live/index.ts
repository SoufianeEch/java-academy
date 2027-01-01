import { Radio } from "lucide-react";
import { lazyScreen, type FeatureDef } from "@/core/feature";

export const liveFeature: FeatureDef = {
  id: "live",
  permission: "overview",
  title: "En direct",
  description: "Qui est en ligne maintenant, sur quelle page et depuis où.",
  icon: Radio,
  ...lazyScreen(() => import("./screen")),
  prefetch: ["admin/overview"],
  keywords: ["en ligne", "présence", "temps réel", "online"],
};
