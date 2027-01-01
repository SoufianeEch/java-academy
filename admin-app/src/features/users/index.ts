import { lazy } from "react";
import { Users } from "lucide-react";
import type { FeatureDef } from "@/core/feature";

export const usersFeature: FeatureDef = {
  id: "users",
  permission: "users",
  title: "Utilisateurs",
  description: "Comptes vérifiés et invités, leur activité, et les actions de modération.",
  icon: Users,
  Screen: lazy(() => import("./screen")),
};
