# Database Reference

Node process runtime uses PostgreSQL.

Cloudflare runtime uses D1.

`packages/database` owns table definitions, Zod schemas, and inferred entities. `apps/server` owns runtime adapters and repositories.

Business modules should only use:

```ts
runtimeCapabilities(c).database.repositories.references();
```

The reference module demonstrates full CRUD, soft delete, restore-by-`namespace + code`, and cursor pagination sorted by `sortOrder`, `code`, and `id`.
