import { z } from "zod";
import {
  DEFAULT_ENV,
  DEFAULT_ENVS,
  DEFAULT_RUNTIME,
  DEFAULT_RUNTIMES,
} from "../constants";

export const appEnvConfigSchema = z.object({
  APP_ENV: z.enum(DEFAULT_ENVS).default(DEFAULT_ENV),
  APP_RUNTIME: z.enum(DEFAULT_RUNTIMES).default(DEFAULT_RUNTIME),
  APP__SERVER_PORT: z.coerce.number().optional(),
  APP__WEB_PORT: z.coerce.number().optional(),
});

export type AppEnvConfigSchema = z.infer<typeof appEnvConfigSchema>;
