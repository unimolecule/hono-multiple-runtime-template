# Server App

<p><strong>English</strong> | <a href="./README.zh-CN.md">Chinese</a></p>

`@unimolecule/hono-multiple-runtime-template-server` is the runnable Hono app for this template. It owns HTTP bootstrap, runtime entrypoints, OpenAPI registration, health checks, and the reference CRUD module, while shared database and env contracts stay in workspace packages.

It includes:

- Node process runtime backed by PostgreSQL.
- Cloudflare Workers runtime backed by D1.
- Runtime capabilities for database access, reference repositories, disk health, and memory health.
- OpenAPI 3.1 document and Scalar API reference in non-production Node runtime and in the Cloudflare entry.

The app boundary is runtime orchestration and HTTP behavior. Database table definitions and reusable schemas come from `@unimolecule/hono-multiple-runtime-template-database`; environment constants and parsing contracts come from `@unimolecule/hono-multiple-runtime-template-envs`.

## Architecture

`runtime entrypoint` -> `bootstrapApp()` -> `middleware` -> `runtimeCapabilities` -> `modules` -> `repositories` -> `runtime database adapter`

Node starts at `src/app/runtime/process/node/index.ts`, serves with `@hono/node-server`, and builds to `dist/process/node/index.mjs` plus `dist/process/node/index.cjs`. Cloudflare starts at `src/app/runtime/isolate/cloudflare/index.ts` and builds to `dist/isolate/cloudflare/index.js`.

## Requirements

- Node.js and pnpm versions managed by the workspace (`pnpm` requires `>=11.0.0`).
- `.env.development` for local development and `.env.production` for production scripts.
- PostgreSQL connection URL when `APP_RUNTIME=node`.
- Cloudflare Worker name and D1 binding metadata when `APP_RUNTIME=cloudflare`.
- Generated `apps/server/wrangler.json` before running Cloudflare development or deploy commands.

## Getting Started

From the repository root:

```bash
pnpm install
cp .env.example .env.development
pnpm dev:node
```

For Cloudflare local development, fill the Cloudflare and D1 variables in `.env.development`, then run:

```bash
pnpm dev:cloudflare
```

`pnpm dev:cloudflare` runs `pnpm dev:prepare` first, which renders `apps/server/wrangler.json` from the active env file.

## Environment

| Variable                     | Purpose                                                              |
| ---------------------------- | -------------------------------------------------------------------- |
| `APP_ENV`                    | Runtime environment, usually `development`, `test`, or `production`. |
| `APP_RUNTIME`                | Runtime selector: `node` or `cloudflare`.                            |
| `APP__SERVER_PORT`           | Node local server port.                                              |
| `APP_API_PREFIX`             | API prefix, defaulting to `api`.                                     |
| `APP_DATABASE_PROVIDER`      | Database provider, `postgres` for Node or `d1` for Cloudflare.       |
| `APP_DATABASE_URL`           | PostgreSQL URL for Node runtime.                                     |
| `APP_CLOUDFLARE_WORKER_NAME` | Cloudflare Worker name used in generated Wrangler config.            |
| `APP_DATABASE_D1_BINDING`    | Cloudflare binding name used by the D1 runtime capability.           |
| `APP_DATABASE_D1_NAME`       | D1 database name written to Wrangler config.                         |
| `APP_DATABASE_D1_ID`         | D1 database id written to Wrangler config.                           |

Node and Cloudflare database legality is checked at the database/Wrangler boundary: Node supports PostgreSQL, and Cloudflare supports D1.

## Commands

Run commands from the repository root unless a scoped command is more convenient.

| Command                                                                    | Purpose                                                          |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `pnpm dev:node`                                                            | Start the Node process runtime with `.env.development`.          |
| `pnpm dev:cloudflare`                                                      | Generate Wrangler config and start Cloudflare dev mode.          |
| `pnpm deploy:cloudflare`                                                   | Generate production Wrangler config, upload secrets, and deploy. |
| `pnpm build`                                                               | Build all workspaces.                                            |
| `pnpm test`                                                                | Run workspace tests.                                             |
| `pnpm -F @unimolecule/hono-multiple-runtime-template-server db:push:pg`    | Push PostgreSQL schema in development.                           |
| `pnpm -F @unimolecule/hono-multiple-runtime-template-server db:push:d1`    | Push D1 schema in development.                                   |
| `pnpm -F @unimolecule/hono-multiple-runtime-template-server db:migrate:pg` | Run PostgreSQL production migrations.                            |
| `pnpm -F @unimolecule/hono-multiple-runtime-template-server db:migrate:d1` | Apply production D1 migrations with `--env production --remote`. |
| `pnpm -F @unimolecule/hono-multiple-runtime-template-server cf:type`       | Generate Cloudflare binding types.                               |

## Runtime Behavior

Business modules resolve runtime-specific work through `runtimeCapabilities(c)`. Database access is a callable capability, and repository factories hang from the same boundary:

```ts
const database = await runtimeCapabilities(c).database();
const references = runtimeCapabilities(c).database.repositories.references();
```

Node registers PostgreSQL repositories and supports disk and memory checks through `@unimolecule/utils/node`. Cloudflare registers SQLite/D1 repositories and returns `unsupported` for disk and memory checks because those process-level metrics are not available in the isolate runtime.

The reference module demonstrates database-backed CRUD, soft delete, restore-by-`namespace + code`, default `gender` seed values, and list pagination. Paginated list responses put rows in `data.result` and pagination metadata in `data.pagination`.

## API Routes

Routes use the default `APP_API_PREFIX=api` unless the env overrides it.

| Method   | Path                               | Purpose                                                                |
| -------- | ---------------------------------- | ---------------------------------------------------------------------- |
| `GET`    | `/openapi`                         | Scalar API reference UI.                                               |
| `GET`    | `/document`                        | OpenAPI 3.1 JSON document.                                             |
| `GET`    | `/api/healths`                     | Aggregated disk, memory, network, database, and reserved Redis health. |
| `GET`    | `/api/healths/disk`                | Disk health when the runtime supports it.                              |
| `GET`    | `/api/healths/memory`              | Memory health when the runtime supports it.                            |
| `GET`    | `/api/healths/network`             | Outbound network health.                                               |
| `GET`    | `/api/healths/database`            | Active database adapter health.                                        |
| `GET`    | `/api/healths/redis`               | Reserved Redis health placeholder.                                     |
| `GET`    | `/api/references/{namespace}`      | List references in one namespace.                                      |
| `POST`   | `/api/references/{namespace}`      | Create or restore a reference.                                         |
| `GET`    | `/api/references/{namespace}/{id}` | Get one reference.                                                     |
| `PATCH`  | `/api/references/{namespace}/{id}` | Update mutable reference fields.                                       |
| `DELETE` | `/api/references/{namespace}/{id}` | Soft-delete one reference.                                             |

## Deployment

For Node hosts, run `pnpm build` and deploy either `apps/server/dist/process/node/index.cjs` or `apps/server/dist/process/node/index.mjs` according to the host's module format.

For Cloudflare Workers, use `pnpm deploy:cloudflare`. Wrangler config is generated from `scripts/write-wrangler-file`, with development pointing to `src/app/runtime/isolate/cloudflare/index.ts` and production pointing to `dist/isolate/cloudflare/index.js`.

## Reference

- [Runtime reference](./docs/references/runtime.md)
- [Database reference](./docs/references/database.md)
- [Wrangler reference](./docs/references/wrangler.md)
- [Database package](../../packages/database/README.md)
- [Env package](../../packages/envs/README.md)
