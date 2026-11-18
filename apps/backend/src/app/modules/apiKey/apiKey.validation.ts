import { z } from 'zod';

const createApiKeyZodSchema = z.object({
  body: z.object({
    name: z.string({
      required_error: 'Key name is required',
    }).min(2, 'Name must be at least 2 characters'),
    churchId: z.string().optional(),
    scopes: z.array(z.string()).min(1, 'At least one scope is required').optional(),
    expiresAt: z.string().datetime().optional().nullable(),
  }),
});

const updateApiKeyZodSchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    scopes: z.array(z.string()).optional(),
    isActive: z.boolean().optional(),
    expiresAt: z.string().datetime().optional().nullable(),
  }),
});

const toggleCatalogAccessZodSchema = z.object({
  body: z.object({
    isPublicApi: z.boolean({
      required_error: 'isPublicApi boolean is required',
    }),
  }),
});

export const ApiKeyValidation = {
  createApiKeyZodSchema,
  updateApiKeyZodSchema,
  toggleCatalogAccessZodSchema,
};
