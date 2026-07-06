import { z } from "@hono/zod-openapi";
import { ReferenceSchema as BaseReferenceSchema } from "@unimolecule/hono-multiple-runtime-template-database/entities/plain-zod-schema";
import { PaginationQuerySchema, PaginationSchema } from "@/shared/models";

export const ReferenceSchema = BaseReferenceSchema.extend({
  code: BaseReferenceSchema.shape.code.openapi({
    description: "Stable machine-readable reference code.",
    example: "unknown",
  }),
  createdAt: BaseReferenceSchema.shape.createdAt.openapi({
    description: "Reference creation timestamp.",
    example: "2026-06-21T12:00:00.000Z",
  }),
  deletedAt: BaseReferenceSchema.shape.deletedAt.openapi({
    description: "Reference deletion timestamp.",
    example: null,
  }),
  description: BaseReferenceSchema.shape.description.openapi({
    description: "Reference description.",
    example: null,
  }),
  enabled: BaseReferenceSchema.shape.enabled.openapi({
    description: "Whether the reference can be selected by operators.",
    example: true,
  }),
  id: BaseReferenceSchema.shape.id.openapi({
    description: "Reference ID.",
    example: "8f07a37b-b7dc-41f0-a9d5-3f9c28e12f2a",
  }),
  label: BaseReferenceSchema.shape.label.openapi({
    description: "Human-readable reference label.",
    example: "Unknown",
  }),
  namespace: BaseReferenceSchema.shape.namespace.openapi({
    description: "Reference namespace.",
    example: "gender",
  }),
  sortOrder: BaseReferenceSchema.shape.sortOrder.openapi({
    description: "Display order within the namespace.",
    example: 30,
  }),
  updatedAt: BaseReferenceSchema.shape.updatedAt.openapi({
    description: "Reference update timestamp.",
    example: "2026-06-21T12:00:00.000Z",
  }),
}).openapi({
  description: "Reference.",
});

export const ReferenceListSchema = z.object({
  pagination: PaginationSchema,
  result: z.array(ReferenceSchema),
});

export const ReferenceNamespaceParamsSchema = z.object({
  namespace: z.string().min(1).max(80).openapi({
    description: "Reference namespace.",
    example: "gender",
  }),
});

export const ReferenceIdParamsSchema = ReferenceNamespaceParamsSchema.extend({
  id: z.string().min(1).openapi({
    description: "Reference ID.",
    example: "8f07a37b-b7dc-41f0-a9d5-3f9c28e12f2a",
  }),
});

export const ReferenceListQuerySchema = PaginationQuerySchema.extend({
  enabled: z.coerce.boolean().optional().openapi({
    description: "Filter by enabled state.",
    example: true,
  }),
});

export const CreateReferenceBodySchema = z.object({
  code: z.string().min(1).max(80).openapi({
    description: "Stable machine-readable reference code.",
    example: "unknown",
  }),
  enabled: z.boolean().optional().openapi({
    description: "Whether the reference can be selected by operators.",
    example: true,
  }),
  label: z.string().min(1).max(120).openapi({
    description: "Human-readable reference label.",
    example: "Unknown",
  }),
  sortOrder: z.number().int().optional().openapi({
    description: "Display order within the namespace.",
    example: 30,
  }),
});

export const UpdateReferenceBodySchema = z
  .object({
    code: z.string().min(1).max(80).optional().openapi({
      description: "Stable machine-readable reference code.",
      example: "unknown",
    }),
    enabled: z.boolean().optional().openapi({
      description: "Whether the reference can be selected by operators.",
      example: true,
    }),
    label: z.string().min(1).max(120).optional().openapi({
      description: "Human-readable reference label.",
      example: "Unknown",
    }),
    sortOrder: z.number().int().optional().openapi({
      description: "Display order within the namespace.",
      example: 30,
    }),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required",
  });
