import { describe, expect, it } from "vitest";
import { createTestContext } from "./helpers";

describe("runtime capabilities", () => {
  it("exposes reference repositories through database capabilities", () => {
    const { capabilities } = createTestContext();
    expect(typeof capabilities.database.repositories.references).toBe(
      "function",
    );
    expect(capabilities.database.repositories.references()).toHaveProperty(
      "findById",
    );
  });
});
