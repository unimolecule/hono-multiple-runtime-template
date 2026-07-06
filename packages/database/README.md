# `@unimolecule/hono-multiple-runtime-template-database`

<p><strong>English</strong> | <a href="./README.zh-CN.md">Chinese</a></p>

`@unimolecule/hono-multiple-runtime-template-database` is the schema package for the multiple-runtime Hono template. It owns Drizzle table definitions, Drizzle-Zod schemas, and inferred entity types that can be shared by the server runtime adapters and application modules.

It supports:

- PostgreSQL Drizzle models for Node process runtime.
- SQLite/D1 Drizzle models for Cloudflare runtime.
- Drizzle-Zod `insert`, `update`, and `select` schemas for each dialect.
- Plain Zod entity schemas for HTTP/OpenAPI surfaces that must stay independent from Drizzle runtime code.

This package is schema-only. It does not open database connections, read env files, inspect `process.env`, access Worker bindings, or choose a runtime database strategy. Runtime database strategy belongs in applications, especially `apps/server/src/infra/database`.

## Architecture

`Drizzle models` -> `Drizzle-Zod schemas` -> `entity types` -> `server repositories and OpenAPI schemas`

PostgreSQL and SQLite/D1 stay in separate dialect entrypoints. The server imports dialect-specific models and schemas for migrations and repositories, while OpenAPI-facing code should prefer plain Zod entity schemas when it does not need Drizzle.

## Requirements

- `drizzle-orm`
- `drizzle-zod`
- `zod`
- App-owned Drizzle config for schema generation and migrations.

Migrations are generated and applied from `apps/server`; this package only provides the table and schema source of truth.

## Exports

The package root is intentionally not exported. Consumers must import a boundary subpath.

| Subpath                                                                          | Purpose                                                      |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `@unimolecule/hono-multiple-runtime-template-database/models`                    | Aggregate PostgreSQL and SQLite/D1 table exports.            |
| `@unimolecule/hono-multiple-runtime-template-database/models/postgres`           | PostgreSQL table exports.                                    |
| `@unimolecule/hono-multiple-runtime-template-database/models/sqlite`             | SQLite/D1 table exports.                                     |
| `@unimolecule/hono-multiple-runtime-template-database/schemas`                   | Aggregate Drizzle-Zod schema exports.                        |
| `@unimolecule/hono-multiple-runtime-template-database/schemas/postgres`          | PostgreSQL Drizzle-Zod schemas.                              |
| `@unimolecule/hono-multiple-runtime-template-database/schemas/sqlite`            | SQLite/D1 Drizzle-Zod schemas.                               |
| `@unimolecule/hono-multiple-runtime-template-database/entities`                  | Aggregate inferred entity types.                             |
| `@unimolecule/hono-multiple-runtime-template-database/entities/postgres`         | PostgreSQL inferred entity types.                            |
| `@unimolecule/hono-multiple-runtime-template-database/entities/sqlite`           | SQLite/D1 inferred entity types.                             |
| `@unimolecule/hono-multiple-runtime-template-database/entities/plain-zod-schema` | Drizzle-independent Zod entity schemas for HTTP/OpenAPI use. |

## Usage

Use dialect models when constructing runtime-specific database clients or app-owned Drizzle config:

```ts
import { postgresReferences } from "@unimolecule/hono-multiple-runtime-template-database/models/postgres";
import { sqliteReferences } from "@unimolecule/hono-multiple-runtime-template-database/models/sqlite";
```

Use Drizzle-Zod schemas when validating database-shaped rows or writes:

```ts
import { insertPostgresReferenceSchema } from "@unimolecule/hono-multiple-runtime-template-database/schemas/postgres";
import { selectSqliteReferenceSchema } from "@unimolecule/hono-multiple-runtime-template-database/schemas/sqlite";
```

Use inferred entity types for repository contracts:

```ts
import type { SelectPostgresReference } from "@unimolecule/hono-multiple-runtime-template-database/entities/postgres";
import type { SelectSqliteReference } from "@unimolecule/hono-multiple-runtime-template-database/entities/sqlite";
```

Use plain Zod schemas when a module needs an HTTP-safe schema without pulling Drizzle or a database dialect into the runtime surface:

```ts
import { ReferenceSchema } from "@unimolecule/hono-multiple-runtime-template-database/entities/plain-zod-schema";
```

## Reference Table

The current package defines the `references` table for both PostgreSQL and SQLite/D1.

| Column        | Purpose                                           |
| ------------- | ------------------------------------------------- |
| `id`          | Primary key.                                      |
| `namespace`   | Logical reference group.                          |
| `code`        | Stable machine-readable value within a namespace. |
| `label`       | Human-readable label.                             |
| `description` | Optional description.                             |
| `enabled`     | Whether the option can be selected.               |
| `sortOrder`   | Display order within the namespace.               |
| `createdAt`   | Creation timestamp.                               |
| `updatedAt`   | Update timestamp.                                 |
| `deletedAt`   | Soft-delete timestamp.                            |

Both dialects define a unique index on `namespace + code` and a list index on `namespace`, `enabled`, `sortOrder`, `code`, and `id`.

## Runtime Notes

PostgreSQL uses `timestamp(..., { withTimezone: true })`. SQLite/D1 stores timestamps as integer `timestamp_ms` values. The plain `ReferenceSchema` serializes date fields as ISO datetime strings for HTTP responses and OpenAPI schemas.

Keep new tables, dialect schemas, inferred entities, and plain HTTP-safe schemas aligned in the same change. If a schema belongs to application behavior rather than database shape, keep it in the owning app module instead of this package.
