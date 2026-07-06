import { registerHealthController } from "@/app/modules/health";
import { registerReferenceController } from "@/app/modules/reference";
import type { AppOpenAPI } from "./register-openapi";

/**
 * Route aggregation only; concrete route behavior lives in modules.
 */
export function registerRoutes(app: AppOpenAPI) {
  registerHealthController(app);
  registerReferenceController(app);
}
