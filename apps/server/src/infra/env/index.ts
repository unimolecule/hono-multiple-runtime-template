import { configSchema } from "@unimolecule/hono-multiple-runtime-template-envs";
import { formatZodError, isIsolateRuntime } from "@/utils";
import { throwAppServerError as throwError } from "../../../internal";
import { parseIsolateConfig, type IsolateConfig } from "./isolate";
import { parseProcessConfig, type ProcessConfig } from "./process";
import { normalizeEnv } from "./shared";

const runtimeSchema = configSchema.pick({
  APP_RUNTIME: true,
});

export type RuntimeConfig = ProcessConfig | IsolateConfig;

/**
 * Parse and validate raw runtime environment input.
 * This is the public entry used by providers and bootstrap validation.
 */
export function getRuntimeConfig(rawEnv: unknown): RuntimeConfig {
  return parseRuntimeConfig(rawEnv);
}

/**
 * Normalize raw env, read APP_RUNTIME, and dispatch to isolate or process schema.
 */
function parseRuntimeConfig(rawEnv: unknown): RuntimeConfig {
  const env = normalizeEnv(rawEnv);
  const runtimeResult = runtimeSchema.safeParse(env);
  if (!runtimeResult.success)
    throwError(
      `runtime parse env entry error`,
      formatZodError(runtimeResult.error),
    );

  if (isIsolateRuntime(runtimeResult.data.APP_RUNTIME)) {
    return parseIsolateConfig(env);
  }

  return parseProcessConfig(env);
}
