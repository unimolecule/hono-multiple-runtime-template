import { defineConfig } from "tsdown";

export default defineConfig({
  entry: [
    "./src/models/index.ts",
    "./src/models/postgres/references.ts",
    "./src/models/sqlite/references.ts",
    "./src/schemas/index.ts",
    "./src/schemas/postgres/references.ts",
    "./src/schemas/sqlite/references.ts",
    "./src/entities/index.ts",
  ],
  format: ["esm"],
  dts: true,
  tsconfig: "./tsconfig.json",
  outDir: "dist",
});
