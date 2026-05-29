import { Hono } from 'hono'
import type { Context } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { Prisma } from '../generated/prisma/client'
import { prisma } from '../db'
import { logger } from '../logger'
import {
  createProductSchema,
  updateProductSchema,
  productIdParamSchema,
  listProductsQuerySchema,
} from '../schemas/products'

export const products = new Hono()

function handlePrismaError(c: Context, e: unknown): Response {
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === 'P2002') {
      logger.warn('sku conflict', { code: e.code })
      return c.json({ error: 'sku already exists' }, 409)
    }
    if (e.code === 'P2003') {
      logger.warn('invalid category_id', { code: e.code })
      return c.json({ error: 'category_id does not exist' }, 400)
    }
    if (e.code === 'P2025') {
      logger.warn('product not found', { code: e.code })
      return c.json({ error: 'Product not found' }, 404)
    }
  }
  throw e
}

function formatValidationError(
  result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } },
  c: Context,
) {
  if (!result.success && result.error) {
    return c.json(
      {
        error: 'Validation failed',
        issues: result.error.issues.map((i) => ({
          field: i.path.map(String).join('.'),
          message: i.message,
        })),
      },
      400,
    )
  }
}

products.get('/', zValidator('query', listProductsQuerySchema, formatValidationError), async (c) => {
  const { page, limit, category_id, in_stock, name } = c.req.valid('query')
  const where: Prisma.productsWhereInput = {
    ...(category_id !== undefined && { category_id }),
    ...(in_stock !== undefined && { in_stock }),
    ...(name && { name: { contains: name, mode: 'insensitive' } }),
  }
  const [data, total] = await Promise.all([
    prisma.products.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { id: 'asc' },
    }),
    prisma.products.count({ where }),
  ])
  return c.json({ data, page, limit, total })
})

products.get('/:id', zValidator('param', productIdParamSchema, formatValidationError), async (c) => {
  const { id } = c.req.valid('param')
  const product = await prisma.products.findUnique({ where: { id } })
  if (!product) return c.json({ error: 'Product not found' }, 404)
  return c.json(product)
})

products.post('/', zValidator('json', createProductSchema, formatValidationError), async (c) => {
  const data = c.req.valid('json')
  try {
    const product = await prisma.products.create({ data })
    logger.info('product created', { id: product.id, sku: product.sku })
    return c.json(product, 201)
  } catch (e) {
    return handlePrismaError(c, e)
  }
})

products.patch(
  '/:id',
  zValidator('param', productIdParamSchema, formatValidationError),
  zValidator('json', updateProductSchema, formatValidationError),
  async (c) => {
    const { id } = c.req.valid('param')
    const data = c.req.valid('json')
    try {
      const product = await prisma.products.update({ where: { id }, data })
      logger.info('product updated', { id })
      return c.json(product)
    } catch (e) {
      return handlePrismaError(c, e)
    }
  },
)

products.delete('/:id', zValidator('param', productIdParamSchema, formatValidationError), async (c) => {
  const { id } = c.req.valid('param')
  try {
    await prisma.products.delete({ where: { id } })
    logger.info('product deleted', { id })
    return c.body(null, 204)
  } catch (e) {
    return handlePrismaError(c, e)
  }
})
