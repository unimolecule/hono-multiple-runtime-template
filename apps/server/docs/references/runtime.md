# Runtime Reference

`APP_RUNTIME` is the user-facing runtime selector.

```txt
APP_RUNTIME=node       -> apps/server/src/app/runtime/process
APP_RUNTIME=cloudflare -> apps/server/src/app/runtime/isolate/cloudflare
```

Runtime entries create the Hono app and inject `runtimeEnv` plus `runtimeCapabilities` before routes run.

Process runtime may import Node-only packages such as `pg`, `drizzle-orm/node-postgres`, and `@logtape/file`.

Cloudflare runtime may import D1 and `drizzle-orm/d1`, but must not import Node-only packages.
