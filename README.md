# Hono Multiple Runtime Template

<p><strong>English</strong> | <a href="./README.zh-CN.md">Chinese</a></p>

Hono Multiple Runtime Template is a pnpm monorepo for a small Hono backend that can run as either a Node process or a Cloudflare Worker. The server owns runtime orchestration and HTTP behavior, while shared workspace packages own reusable environment contracts and database schemas.

## Getting Started

Install dependencies, copy the development env example, then start the Node runtime from the repository root:

```bash
pnpm install
cp .env.example .env.development
pnpm dev:node
```

Use the Cloudflare runtime after filling the Cloudflare and D1 variables in `.env.development`:

```bash
pnpm dev:cloudflare
```

`pnpm dev:cloudflare` runs `pnpm dev:prepare` first, which renders `apps/server/wrangler.json` from the active env file.

## Workspaces

### Apps

| Workspace                                                                    | Type | Description                                                                                |
| ---------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------ |
| [`@unimolecule/hono-multiple-runtime-template-server`](./apps/server#readme) | app  | Hono server for Node and Cloudflare runtime entrypoints, OpenAPI routes, health, and CRUD. |

### Shared Packages

| Workspace                                                                            | Type    | Description                                                                  |
| ------------------------------------------------------------------------------------ | ------- | ---------------------------------------------------------------------------- |
| [`@unimolecule/hono-multiple-runtime-template-database`](./packages/database#readme) | package | Drizzle models, Drizzle-Zod schemas, and entity types for PostgreSQL and D1. |
| [`@unimolecule/hono-multiple-runtime-template-envs`](./packages/envs#readme)         | package | Runtime-neutral environment constants and Zod config schemas.                |

## Architecture

Dependency direction stays one-way:

```text
packages/envs
  -> apps/server

packages/database
  -> apps/server

external runtime-neutral libraries
  -> packages/*
  -> apps/*
```

`apps/server` selects runtime infrastructure through env-driven capability boundaries. `APP_RUNTIME=node` starts `apps/server/src/app/runtime/process/node/index.ts` and uses PostgreSQL. `APP_RUNTIME=cloudflare` starts `apps/server/src/app/runtime/isolate/cloudflare/index.ts` and uses D1.

Business modules access storage through the runtime capability boundary:

```ts
runtimeCapabilities(c).database.repositories.references();
```

## Requirements

- Node.js `26.2.0`, declared in [`pnpm-workspace.yaml`](./pnpm-workspace.yaml).
- pnpm `>=11.0.0`.
- `.env.development` for local development and `.env.production` for production scripts.
- PostgreSQL URL for Node runtime.
- Cloudflare Worker and D1 metadata for Cloudflare runtime.

Do not commit secrets from env files, Cloudflare tokens, database URLs, or private keys.

## Commands

| Command                  | Description                                                                      |
| ------------------------ | -------------------------------------------------------------------------------- |
| `pnpm dev:prepare`       | Generate `apps/server/wrangler.json` from `.env.development`.                    |
| `pnpm dev:node`          | Start the Node process runtime with `.env.development`.                          |
| `pnpm dev:cloudflare`    | Generate Wrangler config and start Cloudflare dev mode.                          |
| `pnpm dev`               | Alias for `pnpm dev:node`.                                                       |
| `pnpm deploy:prepare`    | Generate `apps/server/wrangler.json` from `.env.production`.                     |
| `pnpm deploy:cloudflare` | Generate production Wrangler config, upload secrets, and deploy to Cloudflare.   |
| `pnpm build`             | Build all workspaces.                                                            |
| `pnpm test`              | Run workspace tests.                                                             |
| `pnpm format`            | Run workspace formatting scripts.                                                |
| `pnpm lint`              | Run workspace lint scripts.                                                      |
| `pnpm clean`             | Remove generated outputs and dependency/cache folders through workspace scripts. |

Focused commands are preferred during feature work:

```bash
pnpm -F @unimolecule/hono-multiple-runtime-template-server test
pnpm -F @unimolecule/hono-multiple-runtime-template-server build
pnpm -F @unimolecule/hono-multiple-runtime-template-database build
pnpm -F @unimolecule/hono-multiple-runtime-template-envs build
```

## API

Routes use the default `APP_API_PREFIX=api` unless the env overrides it.

| Method   | Path                               | Description                                                            |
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

## Documentation

- Root README files stay navigational and architectural.
- Server operating details live in [`apps/server/README.md`](./apps/server/README.md) and [`apps/server/README.zh-CN.md`](./apps/server/README.zh-CN.md).
- Database package details live in [`packages/database/README.md`](./packages/database/README.md) and [`packages/database/README.zh-CN.md`](./packages/database/README.zh-CN.md).
- Env package details live in [`packages/envs/README.md`](./packages/envs/README.md) and [`packages/envs/README.zh-CN.md`](./packages/envs/README.zh-CN.md).
- Server reference material lives under [`apps/server/docs/references`](./apps/server/docs/references), including [runtime](./apps/server/docs/references/runtime.md), [database](./apps/server/docs/references/database.md), and [Wrangler](./apps/server/docs/references/wrangler.md).

## Generated Files

Root prepare scripts own generated Wrangler config. Do not hand-edit `apps/server/wrangler.json` unless the task is specifically debugging generated output.

## Deployment

For Node hosts, run `pnpm build` and deploy either `apps/server/dist/process/node/index.cjs` or `apps/server/dist/process/node/index.mjs` according to the host's module format.

For Cloudflare Workers, production deployment starts from `.env.production`:

```bash
pnpm deploy:prepare
pnpm deploy:cloudflare
```
