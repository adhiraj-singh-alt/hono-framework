import { z } from 'zod'

export const createProductSchema = z.object({
  name: z.string().min(1),
  sku: z.string().min(1),
  category_id: z.number().int().positive(),
  price: z.number().positive(),
  in_stock: z.boolean().optional(),
})

export const updateProductSchema = createProductSchema
  .partial()
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field must be provided',
  })

export const productIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export const listProductsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  category_id: z.coerce.number().int().positive().optional(),
  in_stock: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  name: z.string().min(1).optional(),
})
