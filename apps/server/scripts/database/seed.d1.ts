import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { requireD1SeedTarget } from "./env";

const SEED_REFERENCES = [
  {
    code: "male",
    id: "seed-reference-00000000-0000-4000-8000-000000000001",
    label: "Male",
    sortOrder: 10,
  },
  {
    code: "female",
    id: "seed-reference-00000000-0000-4000-8000-000000000002",
    label: "Female",
    sortOrder: 20,
  },
] as const;

/**
 * Writes a temporary SQL seed file and executes it with Wrangler D1.
 */
async function main() {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 1000 * 60 * 60 * 24);
  const tempDir = await mkdtemp(join(tmpdir(), "hono-template-d1-seed-"));
  const seedFilePath = join(tempDir, "seed.sql");

  try {
    await writeFile(
      seedFilePath,
      createSeedSql({
        expiresAt,
        now,
      }),
      "utf8",
    );

    await executeWranglerD1Seed(seedFilePath);
  } finally {
    await rm(tempDir, { force: true, recursive: true });
  }
}

/**
 * Creates idempotent SQL for the SQLite/D1 references table.
 */
function createSeedSql(input: { expiresAt: Date; now: Date }) {
  const now = input.now.getTime();

  return SEED_REFERENCES.map(
    (reference) => `
INSERT INTO references (
  id,
  namespace,
  code,
  label,
  description,
  enabled,
  sort_order,
  created_at,
  updated_at,
  deleted_at
) VALUES (
  ${sqlString(reference.id)},
  'gender',
  ${sqlString(reference.code)},
  ${sqlString(reference.label)},
  NULL,
  1,
  ${reference.sortOrder},
  ${now},
  ${now},
  NULL
) ON CONFLICT(namespace, code) DO UPDATE SET
  label = excluded.label,
  enabled = excluded.enabled,
  sort_order = excluded.sort_order,
  updated_at = excluded.updated_at,
  deleted_at = excluded.deleted_at;
`,
  )
    .join("\n")
    .trimStart();
}

/**
 * Escapes a string literal for this controlled seed SQL payload.
 */
function sqlString(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

/**
 * Executes the seed SQL against remote D1 by default. Set D1_SEED_LOCAL=true
 * for an explicit local Wrangler D1 seed.
 */
async function executeWranglerD1Seed(seedFilePath: string): Promise<void> {
  const { binding, remote, wranglerEnv } = requireD1SeedTarget();
  const args = ["d1", "execute", binding];

  if (wranglerEnv) {
    args.push("--env", wranglerEnv);
  }

  args.push(remote ? "--remote" : "--local", "--file", seedFilePath, "--yes");

  await new Promise<void>((resolve, reject) => {
    const child = spawn("wrangler", args, {
      stdio: "inherit",
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`wrangler ${args.join(" ")} exited with code ${code}`));
    });
  });

  console.info(
    JSON.stringify(
      {
        file: {
          references: SEED_REFERENCES.map((reference) => reference.code),
        },
        binding,
        ok: true,
        remote,
        wranglerEnv,
      },
      null,
      2,
    ),
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
