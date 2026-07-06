import {
  getPageOffset,
  getReferenceListCursor,
  toReferencesPage,
} from "@/app/modules/reference/repositories/database/shared";
import { getRuntimeConfig } from "@/infra/env";
import { setupProcessLogger } from "@/infra/logger/process";
import { registerProcessLoggerSetup } from "@/infra/provider";
import type { ReferenceRepository } from "@/app/modules/reference/repositories/database";
import type {
  ReferenceCodeLookup,
  ReferenceListInput,
  ReferenceLookup,
  ReferenceRecord,
} from "@/app/modules/reference/types";
import type { RuntimeCapabilities } from "@/app/runtime/runtime-capabilities";
import type { AppEnv } from "@/typings";
import type { Context } from "hono";

registerProcessLoggerSetup(setupProcessLogger);

export function createTestContext() {
  const repository = createMemoryReferenceRepository();
  const capabilities: RuntimeCapabilities = {
    database: Object.assign(
      () =>
        Promise.reject(
          new Error("Database connection is not available in tests"),
        ),
      {
        repositories: {
          references: () => repository,
        },
      },
    ),
    health: {
      disk: () => Promise.resolve({ runtime: "test", status: "unsupported" }),
      memory: () => Promise.resolve({ runtime: "test", status: "unsupported" }),
    },
  };
  const env = getRuntimeConfig({
    APP_CLOUDFLARE_WORKER_NAME: "test-worker",
    APP_ENV: "test",
    APP_RUNTIME: "node",
    APP__SERVER_PORT: 3000,
    APP__WEB_PORT: 5173,
    NODE_ENV: "test",
  });
  const store = new Map<string, unknown>([
    ["runtimeCapabilities", capabilities],
    ["runtimeEnv", env],
  ]);
  const context = {
    get: (key: string) => store.get(key),
    set: (key: string, value: unknown) => store.set(key, value),
  } as unknown as Context<AppEnv>;
  return { capabilities, context, env, repository };
}

function createMemoryReferenceRepository(): ReferenceRepository {
  const records = new Map<string, ReferenceRecord>();

  return {
    create(record) {
      records.set(record.id, { ...record });
      return Promise.resolve();
    },
    delete(input) {
      const record = findById(records, input);
      if (!record) return Promise.resolve();

      records.set(record.id, {
        ...record,
        deletedAt: new Date(),
        updatedAt: new Date(),
      });
      return Promise.resolve();
    },
    findByCode(input) {
      return Promise.resolve(findByCode(records, input, false));
    },
    findByCodeIncludingDeleted(input) {
      return Promise.resolve(findByCode(records, input, true));
    },
    findById(input) {
      return Promise.resolve(findById(records, input));
    },
    list(input) {
      const cursor = getReferenceListCursor(input);
      const filtered = [...records.values()]
        .filter((record) => isListMatch(record, input, cursor))
        .toSorted(compareReferences);
      const offset =
        input.pagination.mode === "page" ? getPageOffset(input.pagination) : 0;
      const rows = filtered.slice(offset, offset + input.pagination.limit + 1);
      const total =
        input.pagination.mode === "page" ? filtered.length : undefined;

      return Promise.resolve(toReferencesPage(rows, input, total));
    },
    update(record) {
      records.set(record.id, { ...record });
      return Promise.resolve();
    },
  };
}

function findById(
  records: Map<string, ReferenceRecord>,
  input: ReferenceLookup,
): ReferenceRecord | null {
  const record = records.get(input.id);
  if (!record || record.namespace !== input.namespace || record.deletedAt) {
    return null;
  }

  return { ...record };
}

function findByCode(
  records: Map<string, ReferenceRecord>,
  input: ReferenceCodeLookup,
  includeDeleted: boolean,
): ReferenceRecord | null {
  const record = [...records.values()].find(
    (item) =>
      item.namespace === input.namespace &&
      item.code === input.code &&
      (includeDeleted || !item.deletedAt),
  );

  return record ? { ...record } : null;
}

function isListMatch(
  record: ReferenceRecord,
  input: ReferenceListInput,
  cursor: Pick<ReferenceRecord, "code" | "id" | "sortOrder"> | null,
): boolean {
  if (record.namespace !== input.namespace || record.deletedAt) return false;
  if (input.enabled !== undefined && record.enabled !== input.enabled) {
    return false;
  }

  return !cursor || isAfterCursor(record, cursor);
}

function compareReferences(a: ReferenceRecord, b: ReferenceRecord): number {
  return (
    a.sortOrder - b.sortOrder ||
    a.code.localeCompare(b.code) ||
    a.id.localeCompare(b.id)
  );
}

function isAfterCursor(
  record: ReferenceRecord,
  cursor: Pick<ReferenceRecord, "code" | "id" | "sortOrder">,
): boolean {
  return (
    record.sortOrder > cursor.sortOrder ||
    (record.sortOrder === cursor.sortOrder && record.code > cursor.code) ||
    (record.sortOrder === cursor.sortOrder &&
      record.code === cursor.code &&
      record.id > cursor.id)
  );
}
