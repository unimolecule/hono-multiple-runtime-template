import { extendConfigSchema } from "../utils";
import { appConfigSchema } from "./app";
import { appEnvConfigSchema as $appConfigSchema } from "./app-env";
import { cacheConfigSchema } from "./cache";
import { cloudflareConfigSchema } from "./cloudflare";
import { databaseSchema } from "./database";
import { fileConfigSchema } from "./file";
import { logConfigSchema } from "./log";
import type { z } from "zod";

export const configSchema = extendConfigSchema(
  appConfigSchema,
  $appConfigSchema,
)
  .extend(cacheConfigSchema.shape)
  .extend(cloudflareConfigSchema.shape)
  .extend(databaseSchema.shape)
  .extend(fileConfigSchema.shape)
  .extend(logConfigSchema.shape);

export type ConfigSchema = z.infer<typeof configSchema>;
