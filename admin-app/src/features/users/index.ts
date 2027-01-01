import { Users } from "lucide-react";
import { lazyScreen, type FeatureDef } from "@/core/feature";

export const usersFeature: FeatureDef = {
  id: "users",
  permission: "users",
  title: "Utilisateurs",
  description: "Comptes vérifiés et invités, leur activité, les blocages et la modération.",
  icon: Users,
  filters: ["date"],
  ...lazyScreen(() => import("./screen")),
  prefetch: ["admin/users"],
  keywords: ["comptes", "ip", "bloqués", "timeline", "activité"],
};
