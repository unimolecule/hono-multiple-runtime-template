# Wrangler Reference

`apps/server/wrangler.json` is generated from `scripts/write-wrangler-file`.

```bash
pnpm dev:prepare
pnpm deploy:prepare
```

The generated config keeps fixed fields at the root and writes runtime values under `env[APP_ENV]`.

Development uses:

```txt
src/app/runtime/isolate/cloudflare/index.ts
```

Production uses:

```txt
dist/isolate/cloudflare/index.js
```

`APP_CLOUDFLARE_D1_BINDING` controls the binding name used by Wrangler and the Cloudflare runtime lookup.
