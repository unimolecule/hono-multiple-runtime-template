import { postgresReferences } from "@unimolecule/hono-multiple-runtime-template-database/models/postgres";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { requirePostgresSeedUrl } from "./env";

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
 * Seeds default reference rows into PostgreSQL.
 */
async function main() {
  const databaseUrl = requirePostgresSeedUrl();
  const pool = new Pool({ connectionString: databaseUrl });
  const db = drizzle({
    client: pool,
    schema: {
      postgresReferences,
    },
  });

  try {
    const now = new Date();
    const references = await db
      .insert(postgresReferences)
      .values(
        SEED_REFERENCES.map((reference) => ({
          code: reference.code,
          createdAt: now,
          deletedAt: null,
          enabled: true,
          id: reference.id,
          label: reference.label,
          namespace: "gender",
          sortOrder: reference.sortOrder,
          updatedAt: now,
        })),
      )
      .onConflictDoUpdate({
        target: [postgresReferences.namespace, postgresReferences.code],
        set: {
          deletedAt: null,
          enabled: true,
          label: postgresReferences.label,
          sortOrder: postgresReferences.sortOrder,
          updatedAt: now,
        },
      })
      .returning({
        code: postgresReferences.code,
        id: postgresReferences.id,
        namespace: postgresReferences.namespace,
      });

    console.info(
      JSON.stringify(
        {
          ok: true,
          references,
        },
        null,
        2,
      ),
    );
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
