# Hono 多运行时模板

<p><a href="./README.md">English</a> | <strong>Chinese</strong></p>

Hono 多运行时模板是一个 pnpm monorepo，用于构建可以运行在 Node process 或 Cloudflare Workers 上的轻量 Hono 后端。server 负责运行时编排和 HTTP 行为，共享 workspace packages 负责可复用的环境变量契约和数据库 schema。

## 快速开始

在仓库根目录安装依赖、复制开发环境变量示例，然后启动 Node runtime：

```bash
pnpm install
cp .env.example .env.development
pnpm dev:node
```

Cloudflare runtime 需要先补齐 `.env.development` 中的 Cloudflare 和 D1 变量：

```bash
pnpm dev:cloudflare
```

`pnpm dev:cloudflare` 会先运行 `pnpm dev:prepare`，根据当前 env 文件渲染 `apps/server/wrangler.json`。

## Workspaces

### Apps

| Workspace                                                                    | 类型 | 说明                                                                              |
| ---------------------------------------------------------------------------- | ---- | --------------------------------------------------------------------------------- |
| [`@unimolecule/hono-multiple-runtime-template-server`](./apps/server#readme) | app  | Hono 服务端，负责 Node 和 Cloudflare 运行时入口、OpenAPI routes、health 和 CRUD。 |

### Shared Packages

| Workspace                                                                            | 类型    | 说明                                                                      |
| ------------------------------------------------------------------------------------ | ------- | ------------------------------------------------------------------------- |
| [`@unimolecule/hono-multiple-runtime-template-database`](./packages/database#readme) | package | 面向 PostgreSQL 和 D1 的 Drizzle models、Drizzle-Zod schemas 和实体类型。 |
| [`@unimolecule/hono-multiple-runtime-template-envs`](./packages/envs#readme)         | package | 运行时无关的环境变量常量和 Zod config schemas。                           |

## 架构

依赖方向保持单向：

```text
packages/envs
  -> apps/server

packages/database
  -> apps/server

external runtime-neutral libraries
  -> packages/*
  -> apps/*
```

`apps/server` 通过环境驱动的 capability 边界选择运行时基础设施。`APP_RUNTIME=node` 启动 `apps/server/src/app/runtime/process/node/index.ts` 并使用 PostgreSQL。`APP_RUNTIME=cloudflare` 启动 `apps/server/src/app/runtime/isolate/cloudflare/index.ts` 并使用 D1。

业务模块通过 runtime capability 边界访问存储：

```ts
runtimeCapabilities(c).database.repositories.references();
```

## 要求

- Node.js `26.2.0`，由 [`pnpm-workspace.yaml`](./pnpm-workspace.yaml) 声明。
- pnpm `>=11.0.0`。
- 本地开发使用 `.env.development`，生产脚本使用 `.env.production`。
- Node runtime 需要 PostgreSQL URL。
- Cloudflare runtime 需要 Cloudflare Worker 和 D1 元数据。

不要提交 env 文件中的 secret、Cloudflare token、数据库 URL 或私钥。

## 命令

| 命令                     | 说明                                                         |
| ------------------------ | ------------------------------------------------------------ |
| `pnpm dev:prepare`       | 从 `.env.development` 生成 `apps/server/wrangler.json`。     |
| `pnpm dev:node`          | 使用 `.env.development` 启动 Node process runtime。          |
| `pnpm dev:cloudflare`    | 生成 Wrangler config 并启动 Cloudflare dev mode。            |
| `pnpm dev`               | `pnpm dev:node` 的别名。                                     |
| `pnpm deploy:prepare`    | 从 `.env.production` 生成 `apps/server/wrangler.json`。      |
| `pnpm deploy:cloudflare` | 生成生产 Wrangler config、上传 secrets 并部署到 Cloudflare。 |
| `pnpm build`             | 构建全部 workspaces。                                        |
| `pnpm test`              | 运行 workspace 测试。                                        |
| `pnpm format`            | 运行各 workspace 的格式化脚本。                              |
| `pnpm lint`              | 运行各 workspace 的 lint 脚本。                              |
| `pnpm clean`             | 通过 workspace 脚本清理生成产物和依赖/缓存目录。             |

功能开发时优先使用聚焦命令：

```bash
pnpm -F @unimolecule/hono-multiple-runtime-template-server test
pnpm -F @unimolecule/hono-multiple-runtime-template-server build
pnpm -F @unimolecule/hono-multiple-runtime-template-database build
pnpm -F @unimolecule/hono-multiple-runtime-template-envs build
```

## API

除非 env 覆盖，下面的路由使用默认 `APP_API_PREFIX=api`。

| Method   | Path                               | 说明                                                |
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

## 文档

- 根 README 保持导航和架构说明。
- server 运行说明放在 [`apps/server/README.md`](./apps/server/README.md) 和 [`apps/server/README.zh-CN.md`](./apps/server/README.zh-CN.md)。
- database package 说明放在 [`packages/database/README.md`](./packages/database/README.md) 和 [`packages/database/README.zh-CN.md`](./packages/database/README.zh-CN.md)。
- env package 说明放在 [`packages/envs/README.md`](./packages/envs/README.md) 和 [`packages/envs/README.zh-CN.md`](./packages/envs/README.zh-CN.md)。
- server reference materials 位于 [`apps/server/docs/references`](./apps/server/docs/references)，包括 [runtime](./apps/server/docs/references/runtime.md)、[database](./apps/server/docs/references/database.md) 和 [Wrangler](./apps/server/docs/references/wrangler.md)。

## 生成文件

根 prepare 脚本负责生成 Wrangler config。除非任务就是调试生成结果，否则不要手动编辑 `apps/server/wrangler.json`。

## 部署

Node host 部署时，先运行 `pnpm build`，再根据平台模块格式部署 `apps/server/dist/process/node/index.cjs` 或 `apps/server/dist/process/node/index.mjs`。

Cloudflare Workers 生产部署从 `.env.production` 开始：

```bash
pnpm deploy:prepare
pnpm deploy:cloudflare
```
