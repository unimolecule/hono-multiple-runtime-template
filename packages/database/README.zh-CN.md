# `@unimolecule/hono-multiple-runtime-template-database`

<p><a href="./README.md">English</a> | <strong>Chinese</strong></p>

`@unimolecule/hono-multiple-runtime-template-database` 是 multiple-runtime Hono template 的 schema package。它负责 Drizzle table definitions、Drizzle-Zod schemas，以及 server runtime adapters 和应用模块可以共享的 inferred entity types。

它支持：

- 面向 Node process runtime 的 PostgreSQL Drizzle models。
- 面向 Cloudflare runtime 的 SQLite/D1 Drizzle models。
- 每个 dialect 对应的 Drizzle-Zod `insert`、`update`、`select` schemas。
- 面向 HTTP/OpenAPI surface 的 plain Zod entity schemas，避免把 Drizzle runtime code 带进这些边界。

这个 package 只负责 schema。它不会打开数据库连接，不读取 env 文件，不检查 `process.env`，不访问 Worker bindings，也不选择 runtime database strategy。运行时数据库策略属于 app，尤其是 `apps/server/src/infra/database`。

## 架构

`Drizzle models` -> `Drizzle-Zod schemas` -> `entity types` -> `server repositories and OpenAPI schemas`

PostgreSQL 和 SQLite/D1 保持独立的 dialect entrypoints。server 会在 migrations 和 repositories 中导入 dialect-specific models 和 schemas；不需要 Drizzle 的 OpenAPI-facing code 应优先使用 plain Zod entity schemas。

## 要求

- `drizzle-orm`
- `drizzle-zod`
- `zod`
- app 自己拥有的 Drizzle config，用于 schema generation 和 migrations。

Migrations 由 `apps/server` 生成和应用；这个 package 只提供 table 和 schema 的事实来源。

## 导出

package root 故意不导出。消费者必须导入明确的 boundary subpath。

| Subpath                                                                          | 作用                                                              |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `@unimolecule/hono-multiple-runtime-template-database/models`                    | 聚合 PostgreSQL 和 SQLite/D1 table exports。                      |
| `@unimolecule/hono-multiple-runtime-template-database/models/postgres`           | PostgreSQL table exports。                                        |
| `@unimolecule/hono-multiple-runtime-template-database/models/sqlite`             | SQLite/D1 table exports。                                         |
| `@unimolecule/hono-multiple-runtime-template-database/schemas`                   | 聚合 Drizzle-Zod schema exports。                                 |
| `@unimolecule/hono-multiple-runtime-template-database/schemas/postgres`          | PostgreSQL Drizzle-Zod schemas。                                  |
| `@unimolecule/hono-multiple-runtime-template-database/schemas/sqlite`            | SQLite/D1 Drizzle-Zod schemas。                                   |
| `@unimolecule/hono-multiple-runtime-template-database/entities`                  | 聚合 inferred entity types。                                      |
| `@unimolecule/hono-multiple-runtime-template-database/entities/postgres`         | PostgreSQL inferred entity types。                                |
| `@unimolecule/hono-multiple-runtime-template-database/entities/sqlite`           | SQLite/D1 inferred entity types。                                 |
| `@unimolecule/hono-multiple-runtime-template-database/entities/plain-zod-schema` | 面向 HTTP/OpenAPI 使用的 Drizzle-independent Zod entity schemas。 |

## 使用

构造 runtime-specific database clients 或 app-owned Drizzle config 时使用 dialect models：

```ts
import { postgresReferences } from "@unimolecule/hono-multiple-runtime-template-database/models/postgres";
import { sqliteReferences } from "@unimolecule/hono-multiple-runtime-template-database/models/sqlite";
```

验证 database-shaped rows 或 writes 时使用 Drizzle-Zod schemas：

```ts
import { insertPostgresReferenceSchema } from "@unimolecule/hono-multiple-runtime-template-database/schemas/postgres";
import { selectSqliteReferenceSchema } from "@unimolecule/hono-multiple-runtime-template-database/schemas/sqlite";
```

repository contracts 使用 inferred entity types：

```ts
import type { SelectPostgresReference } from "@unimolecule/hono-multiple-runtime-template-database/entities/postgres";
import type { SelectSqliteReference } from "@unimolecule/hono-multiple-runtime-template-database/entities/sqlite";
```

模块需要 HTTP-safe schema、且不希望把 Drizzle 或数据库 dialect 拉进 runtime surface 时，使用 plain Zod schemas：

```ts
import { ReferenceSchema } from "@unimolecule/hono-multiple-runtime-template-database/entities/plain-zod-schema";
```

## Reference Table

当前 package 为 PostgreSQL 和 SQLite/D1 都定义了 `references` table。

| Column        | 作用                           |
| ------------- | ------------------------------ |
| `id`          | Primary key。                  |
| `namespace`   | 逻辑 reference 分组。          |
| `code`        | namespace 内稳定的机器可读值。 |
| `label`       | 面向人的显示标签。             |
| `description` | 可选描述。                     |
| `enabled`     | 是否可被选择。                 |
| `sortOrder`   | namespace 内展示顺序。         |
| `createdAt`   | 创建时间戳。                   |
| `updatedAt`   | 更新时间戳。                   |
| `deletedAt`   | 软删除时间戳。                 |

两个 dialect 都定义了 `namespace + code` unique index，以及基于 `namespace`、`enabled`、`sortOrder`、`code`、`id` 的列表索引。

## 运行时说明

PostgreSQL 使用 `timestamp(..., { withTimezone: true })`。SQLite/D1 使用 integer `timestamp_ms` 存储时间戳。plain `ReferenceSchema` 会把日期字段序列化为 ISO datetime strings，用于 HTTP responses 和 OpenAPI schemas。

新增 table 时，要在同一次修改中同步 dialect schemas、inferred entities 和 plain HTTP-safe schemas。如果某个 schema 属于应用行为而不是数据库形状，应放在拥有该行为的 app module，而不是这个 package。
