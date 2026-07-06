import { z } from "zod";
import type { SelectPostgresReference } from "../postgres";

// drizzle do not generate plain zod schema for severless runtime
// so define by self

type ReferenceDateFields = "createdAt" | "updatedAt" | "deletedAt";

export type Reference = Omit<SelectPostgresReference, ReferenceDateFields> & {
  createdAt: string;
  deletedAt: string | null;
  updatedAt: string;
};

export const ReferenceSchema = z.object({
  code: z.string(),
  createdAt: z.iso.datetime(),
  deletedAt: z.iso.datetime().nullable(),
  description: z.string().nullable(),
  enabled: z.boolean(),
  id: z.string(),
  label: z.string(),
  namespace: z.string(),
  sortOrder: z.number().int(),
  updatedAt: z.iso.datetime(),
});
