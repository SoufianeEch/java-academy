import type { FeatureDef } from "@/core/feature";
// @features:imports
import { overviewFeature } from "./overview";
import { reviewsFeature } from "./reviews";
import { usersFeature } from "./users";
import { monitoringFeature } from "./monitoring";
import { controlsFeature } from "./controls";
import { usageFeature } from "./usage";
import { alertsFeature } from "./alerts";
import { systemFeature } from "./system";
import { assistantFeature } from "./assistant";
import { auditFeature } from "./audit";

/**
 * THE FEATURE REGISTRY.
 * Add a feature: create src/features/<id>/ and add ONE line here (order = sidebar order).
 * Remove a feature: delete its folder and its line. Nothing else may reference it.
 */
export const features: FeatureDef[] = [
  // @features:list
  overviewFeature,
  monitoringFeature,
  usersFeature,
  reviewsFeature,
  usageFeature,
  controlsFeature,
  alertsFeature,
  assistantFeature,
  systemFeature,
  auditFeature,
];

export const getFeature = (id: string) => features.find((f) => f.id === id);
