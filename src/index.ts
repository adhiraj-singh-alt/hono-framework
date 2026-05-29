import { Hono } from 'hono'
import { prisma } from './db'
import { products } from './routes/products'
import { logger } from './logger'

const app = new Hono()

app.use('*', async (c, next) => {
  const start = Date.now()
  await next()
  logger.info(`${c.req.method} ${c.req.path} ${c.res.status} ${Date.now() - start}ms`)
})

app.onError((err, c) => {
  logger.error(err.message, { path: c.req.path, stack: err.stack })
  return c.json({ error: 'Internal Server Error' }, 500)
})

app.route('/products', products)

app.get('/', (c) => {
  return c.text('Hello Hono!')
})

app.get('/db/health', async (c) => {
  const [products, orders, customers] = await Promise.all([
    prisma.products.count(),
    prisma.orders.count(),
    prisma.customers.count(),
  ])
  return c.json({ ok: true, products, orders, customers })
})

app.get('/home', (c) => {
  return c.json({ message: 'Welcome to the home page!' })
})

logger.info('Hono app initialized')

export default {
  port: Number(process.env.PORT) || 3000,
  fetch: app.fetch,
}
