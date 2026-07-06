import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  out: "./drizzle/postgres",
  schema: "../../packages/database/src/models/postgres",
});
