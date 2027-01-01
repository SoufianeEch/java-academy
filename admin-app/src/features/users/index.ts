import { Users } from "lucide-react";
import { lazyScreen, type FeatureDef } from "@/core/feature";

export const usersFeature: FeatureDef = {
  id: "users",
  permission: "users",
  title: "Utilisateurs",
  description: "Comptes vérifiés et invités, leur activité, et les actions de modération.",
  icon: Users,
  ...lazyScreen(() => import("./screen")),
  prefetch: ["admin/users"],
  keywords: ["comptes", "ip", "bloqués"],
};
