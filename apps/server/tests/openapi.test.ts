import { describe, expect, it } from "vitest";
import { bootstrapApp } from "@/app/bootstrap";
import { createTestContext } from "./helpers";

describe("OpenAPI", () => {
  it("generates OpenAPI docs with health and reference routes", async () => {
    const test = createTestContext();
    const app = await bootstrapApp({
      createRuntimeCapabilities: () => test.capabilities,
      registerOpenApi: true,
    });

    await expect(app.request("/openapi")).resolves.toHaveProperty(
      "status",
      200,
    );

    const res = await app.request("/document");
    const body = (await res.json()) as { paths: Record<string, unknown> };
    expect(body.paths).toHaveProperty("/api/healths");
    expect(body.paths).toHaveProperty("/api/healths/database");
    expect(body.paths).toHaveProperty("/api/references/{namespace}");
  });
});
