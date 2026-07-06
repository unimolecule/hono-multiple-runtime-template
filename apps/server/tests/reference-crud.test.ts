import { describe, expect, it } from "vitest";
import {
  createReference,
  deleteReference,
  getReference,
  listReferences,
  updateReference,
} from "@/app/modules/reference/service";
import { createTestContext } from "./helpers";

describe("reference CRUD", () => {
  it("creates, lists, updates, soft-deletes, and restores a reference", async () => {
    const { context } = createTestContext();
    const created = await createReference(context, {
      namespace: "demo",
      code: "alpha",
      label: "Alpha",
    });
    expect(created.id).toMatch(/[0-9a-f-]{36}/);

    const listed = await listReferences(context, { namespace: "demo" });
    expect(listed.references).toHaveLength(1);
    expect(listed.references[0]?.code).toBe("alpha");

    const updated = await updateReference(context, {
      namespace: "demo",
      id: created.id,
      label: "Alpha Updated",
    });
    expect(updated.label).toBe("Alpha Updated");

    await deleteReference(context, { namespace: "demo", id: created.id });
    await expect(
      getReference(context, { namespace: "demo", id: created.id }),
    ).rejects.toMatchObject({
      status: 404,
    });

    const restored = await createReference(context, {
      namespace: "demo",
      code: "alpha",
      label: "Alpha Restored",
    });
    expect(restored.id).toBe(created.id);
    expect(restored.createdAt).toEqual(created.createdAt);
    expect(restored.deletedAt).toBeNull();
  });

  it("rejects invalid cursors", async () => {
    const { context } = createTestContext();
    await expect(
      listReferences(context, {
        cursor: toBase64Url(btoa("1:a")),
        namespace: "demo",
      }),
    ).rejects.toMatchObject({
      status: 400,
    });
  });

  it("uses cursor pagination sorted by sortOrder, code, and id", async () => {
    const { context } = createTestContext();
    await createReference(context, {
      namespace: "demo",
      code: "b",
      label: "B",
      sortOrder: 1,
    });
    await createReference(context, {
      namespace: "demo",
      code: "a",
      label: "A",
      sortOrder: 1,
    });
    const first = await listReferences(context, {
      namespace: "demo",
      limit: 1,
    });
    expect(first.references.map((item) => item.code)).toEqual(["a"]);
    expect(first.pagination.mode).toBe("cursor");
    const nextCursor =
      first.pagination.mode === "cursor"
        ? first.pagination.nextCursor
        : undefined;
    expect(nextCursor).toBeTruthy();
    const second = await listReferences(context, {
      namespace: "demo",
      cursor: nextCursor,
      limit: 1,
    });
    expect(second.references.map((item) => item.code)).toEqual(["b"]);
  });
});

function toBase64Url(value: string): string {
  return value.replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
