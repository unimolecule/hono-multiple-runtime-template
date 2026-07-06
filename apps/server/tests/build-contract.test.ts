import { describe, expect, it } from "vitest";

describe("database package export contract", () => {
  it("does not expose the database package root", async () => {
    const importRoot = new Function(
      "return import('@unimolecule/hono-multiple-runtime-template-database')",
    ) as () => Promise<unknown>;
    await expect(importRoot()).rejects.toThrow();
  });

  it("exposes boundary subpaths", async () => {
    await expect(
      import("@unimolecule/hono-multiple-runtime-template-database/models/postgres"),
    ).resolves.toBeTruthy();
    await expect(
      import("@unimolecule/hono-multiple-runtime-template-database/schemas/postgres"),
    ).resolves.toBeTruthy();
    await expect(
      import("@unimolecule/hono-multiple-runtime-template-database/entities"),
    ).resolves.toBeTruthy();
  });
});
