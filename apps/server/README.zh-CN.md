# Server App

<p><a href="./README.md">English</a> | <strong>Chinese</strong></p>

`@unimolecule/hono-multiple-runtime-template-server` 是这个模板里的可运行 Hono 应用。它负责 HTTP 启动、运行时入口、OpenAPI 注册、健康检查和 reference CRUD 模块；共享数据库契约和环境变量契约由 workspace package 提供。

它包含：

- 基于 PostgreSQL 的 Node process 运行时。
- 基于 D1 的 Cloudflare Workers 运行时。
- 面向数据库访问、reference repository、磁盘健康检查、内存健康检查的 runtime capabilities。
- 非生产 Node 运行时和 Cloudflare 入口中的 OpenAPI 3.1 文档与 Scalar API reference。

这个 app 的边界是运行时编排和 HTTP 行为。数据库表定义与可复用 schema 来自 `@unimolecule/hono-multiple-runtime-template-database`；环境变量常量和解析契约来自 `@unimolecule/hono-multiple-runtime-template-envs`。

## 架构

`runtime entrypoint` -> `bootstrapApp()` -> `middleware` -> `runtimeCapabilities` -> `modules` -> `repositories` -> `runtime database adapter`

Node 从 `src/app/runtime/process/node/index.ts` 启动，使用 `@hono/node-server` 对外服务，并构建到 `dist/process/node/index.mjs` 和 `dist/process/node/index.cjs`。Cloudflare 从 `src/app/runtime/isolate/cloudflare/index.ts` 启动，并构建到 `dist/isolate/cloudflare/index.js`。

## 要求

- workspace 管理的 Node.js 和 pnpm 版本，其中 `pnpm` 要求 `>=11.0.0`。
- 本地开发使用 `.env.development`，生产脚本使用 `.env.production`。
- `APP_RUNTIME=node` 时需要 PostgreSQL connection URL。
- `APP_RUNTIME=cloudflare` 时需要 Cloudflare Worker name 和 D1 binding 元数据。
- 运行 Cloudflare dev 或 deploy 命令前，需要生成 `apps/server/wrangler.json`。

## 快速开始

在仓库根目录执行：

```bash
pnpm install
cp .env.example .env.development
pnpm dev:node
```

Cloudflare 本地开发需要先补齐 `.env.development` 中的 Cloudflare 和 D1 变量，然后执行：

```bash
pnpm dev:cloudflare
```

`pnpm dev:cloudflare` 会先运行 `pnpm dev:prepare`，根据当前 env 文件渲染 `apps/server/wrangler.json`。

## 环境变量

| 变量                         | 作用                                                          |
| ---------------------------- | ------------------------------------------------------------- |
| `APP_ENV`                    | 运行环境，通常是 `development`、`test` 或 `production`。      |
| `APP_RUNTIME`                | 运行时选择器：`node` 或 `cloudflare`。                        |
| `APP__SERVER_PORT`           | Node 本地服务端口。                                           |
| `APP_API_PREFIX`             | API 前缀，默认是 `api`。                                      |
| `APP_DATABASE_PROVIDER`      | 数据库 provider，Node 使用 `postgres`，Cloudflare 使用 `d1`。 |
| `APP_DATABASE_URL`           | Node 运行时的 PostgreSQL URL。                                |
| `APP_CLOUDFLARE_WORKER_NAME` | 写入生成版 Wrangler config 的 Cloudflare Worker name。        |
| `APP_DATABASE_D1_BINDING`    | D1 runtime capability 查找 Cloudflare binding 时使用的名称。  |
| `APP_DATABASE_D1_NAME`       | 写入 Wrangler config 的 D1 database name。                    |
| `APP_DATABASE_D1_ID`         | 写入 Wrangler config 的 D1 database id。                      |

Node 和 Cloudflare 的数据库合法性在 database/Wrangler 边界检查：Node 支持 PostgreSQL，Cloudflare 支持 D1。

## 命令

除非需要 scoped 命令，否则从仓库根目录执行。

| 命令                                                                       | 作用                                                      |
| -------------------------------------------------------------------------- | --------------------------------------------------------- |
| `pnpm dev:node`                                                            | 使用 `.env.development` 启动 Node process 运行时。        |
| `pnpm dev:cloudflare`                                                      | 生成 Wrangler config 并启动 Cloudflare dev mode。         |
| `pnpm deploy:cloudflare`                                                   | 生成生产 Wrangler config、上传 secrets 并部署。           |
| `pnpm build`                                                               | 构建全部 workspace。                                      |
| `pnpm test`                                                                | 运行 workspace 测试。                                     |
| `pnpm -F @unimolecule/hono-multiple-runtime-template-server db:push:pg`    | 在开发环境推送 PostgreSQL schema。                        |
| `pnpm -F @unimolecule/hono-multiple-runtime-template-server db:push:d1`    | 在开发环境推送 D1 schema。                                |
| `pnpm -F @unimolecule/hono-multiple-runtime-template-server db:migrate:pg` | 运行 PostgreSQL 生产迁移。                                |
| `pnpm -F @unimolecule/hono-multiple-runtime-template-server db:migrate:d1` | 使用 `--env production --remote` 应用生产 D1 migrations。 |
| `pnpm -F @unimolecule/hono-multiple-runtime-template-server cf:type`       | 生成 Cloudflare binding types。                           |

## 运行时行为

业务模块通过 `runtimeCapabilities(c)` 解析运行时相关能力。数据库访问是一个 callable capability，repository factory 挂在同一个边界上：

```ts
const database = await runtimeCapabilities(c).database();
const references = runtimeCapabilities(c).database.repositories.references();
```

Node 注册 PostgreSQL repositories，并通过 `@unimolecule/utils/node` 支持磁盘和内存检查。Cloudflare 注册 SQLite/D1 repositories；由于 isolate runtime 没有 process 级指标，磁盘和内存检查会返回 `unsupported`。

reference 模块展示了数据库驱动的 CRUD、软删除、基于 `namespace + code` 的恢复、默认 `gender` 种子值和列表分页。分页列表响应把行数据放在 `data.result`，把分页元数据放在 `data.pagination`。

## API 路由

除非 env 覆盖，下面的路由使用默认 `APP_API_PREFIX=api`。

| Method   | Path                               | 作用                                                |
| -------- | ---------------------------------- | --------------------------------------------------- |
| `GET`    | `/openapi`                         | Scalar API reference UI。                           |
| `GET`    | `/document`                        | OpenAPI 3.1 JSON 文档。                             |
| `GET`    | `/api/healths`                     | 聚合磁盘、内存、网络、数据库和预留 Redis 健康检查。 |
| `GET`    | `/api/healths/disk`                | 运行时支持时的磁盘健康检查。                        |
| `GET`    | `/api/healths/memory`              | 运行时支持时的内存健康检查。                        |
| `GET`    | `/api/healths/network`             | 出站网络健康检查。                                  |
| `GET`    | `/api/healths/database`            | 当前数据库 adapter 健康检查。                       |
| `GET`    | `/api/healths/redis`               | 预留 Redis 健康检查占位。                           |
| `GET`    | `/api/references/{namespace}`      | 列出某个 namespace 下的 references。                |
| `POST`   | `/api/references/{namespace}`      | 创建或恢复 reference。                              |
| `GET`    | `/api/references/{namespace}/{id}` | 获取单个 reference。                                |
| `PATCH`  | `/api/references/{namespace}/{id}` | 更新 reference 的可变字段。                         |
| `DELETE` | `/api/references/{namespace}/{id}` | 软删除单个 reference。                              |

## 部署

Node host 部署时，先运行 `pnpm build`，再根据平台模块格式部署 `apps/server/dist/process/node/index.cjs` 或 `apps/server/dist/process/node/index.mjs`。

Cloudflare Workers 部署使用 `pnpm deploy:cloudflare`。Wrangler config 由 `scripts/write-wrangler-file` 生成，development 指向 `src/app/runtime/isolate/cloudflare/index.ts`，production 指向 `dist/isolate/cloudflare/index.js`。

## 参考

- [Runtime reference](./docs/references/runtime.md)
- [Database reference](./docs/references/database.md)
- [Wrangler reference](./docs/references/wrangler.md)
- [Database package](../../packages/database/README.md)
- [Env package](../../packages/envs/README.md)
