import {
  checkProcessDiskUsage,
  checkProcessMemoryUsage,
} from "@unimolecule/utils/node";
import { createPostgresReferenceRepository } from "@/app/modules/reference/repositories/database/postgres";
import {
  disposeProcessDatabase,
  getProcessDatabase,
} from "@/infra/database/process";
import {
  runtimeCapabilityDatabase,
  runtimeCapabilityLazy,
  type RuntimeCapabilities,
} from "../../runtime-capabilities";
import type { RuntimeConfig } from "@/infra/env";

export type NodeRuntimeCapabilities = RuntimeCapabilities;

export function runtimeCapabilityNode(options: {
  runtimeEnv: RuntimeConfig;
}): NodeRuntimeCapabilities {
  const { runtimeEnv } = options;
  const databaseLazy = runtimeCapabilityLazy(() =>
    getProcessDatabase(runtimeEnv),
  );
  const database = runtimeCapabilityDatabase(databaseLazy, {
    references: () => createPostgresReferenceRepository(databaseLazy()),
  });

  return {
    database,
    health: {
      disk: async () => ({
        ...(await checkProcessDiskUsage()),
        runtime: runtimeEnv.APP_RUNTIME,
      }),
      memory: () => ({
        ...checkProcessMemoryUsage(),
        runtime: runtimeEnv.APP_RUNTIME,
      }),
    },
  };
}

export async function runtimeCapabilityNodeDispose(): Promise<void> {
  await disposeProcessDatabase();
}
