import { createSqliteReferenceRepository } from "@/app/modules/reference/repositories/database/sqlite";
import { createIsolateDatabase } from "@/infra/database/isolate";
import { runtimeNotSupported } from "@/utils/runtime";
import {
  runtimeCapabilityDatabase,
  runtimeCapabilityLazy,
  type RuntimeCapabilities,
} from "../../runtime-capabilities";
import { isCloudflareD1Database, requireCloudflareBinding } from "./bindings";
import type { RuntimeConfig } from "@/infra/env";

type CloudflareRuntimeCapabilityOptions = {
  env: Record<string, unknown>;
  runtimeEnv: RuntimeConfig;
};

export type CloudflareRuntimeCapabilities = RuntimeCapabilities;

export function runtimeCapabilityCloudflare(
  options: CloudflareRuntimeCapabilityOptions,
): CloudflareRuntimeCapabilities {
  const { env, runtimeEnv } = options;
  const databaseLazy = runtimeCapabilityLazy(() =>
    createIsolateDatabase(runtimeEnv, {
      d1: requireConfiguredCloudflareBinding(
        env,
        runtimeEnv.APP_DATABASE_D1_BINDING,
        "APP_DATABASE_D1_BINDING",
        isCloudflareD1Database,
      ),
    }),
  );
  const database = runtimeCapabilityDatabase(databaseLazy, {
    references: () => createSqliteReferenceRepository(databaseLazy()),
  });

  return {
    database,
    health: {
      disk: () => runtimeNotSupported({ runtime: runtimeEnv.APP_RUNTIME }),
      memory: () => runtimeNotSupported({ runtime: runtimeEnv.APP_RUNTIME }),
    },
  };
}

function requireConfiguredCloudflareBinding<T>(
  env: Record<string, unknown>,
  binding: string | undefined,
  bindingConfigKey: string,
  validate: (value: unknown) => value is T,
): T {
  if (!binding) {
    return requireCloudflareBinding(undefined, bindingConfigKey, validate);
  }

  return requireCloudflareBinding(env[binding], binding, validate);
}
