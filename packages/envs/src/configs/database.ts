import { z } from "zod";
import { DEFAULT_APP_DATABASE_PROVIDERS } from "../constants";

export const databaseSchema = z.object({
  APP_DATABASE_URL: z.url().optional(),
  APP_DATABASE_PROVIDER: z.enum(DEFAULT_APP_DATABASE_PROVIDERS).optional(),
  APP_DATABASE_D1_BINDING: z.string().optional(),
  APP_DATABASE_D1_NAME: z.string().optional(),
  APP_DATABASE_D1_ID: z.string().optional(),
});

export type DatabaseSchema = z.infer<typeof databaseSchema>;
