import Fastify from 'fastify'
import cors from '@fastify/cors'
import fastifyStatic from '@fastify/static'
import { config } from './config.js'
import { userByToken } from './auth.js'
import { registerRoutes } from './routes.js'

export function buildApp() {
  const app = Fastify({ logger: true, bodyLimit: 512 * 1024 })

  app.register(cors, {
    origin: config.corsOrigin.length ? config.corsOrigin : false,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  })

  // 静态资源：场景图 / 人物像 / 配音（原型 demo 的 assets 目录结构原样保留）
  if (config.assetsDir) {
    app.register(fastifyStatic, {
      root: config.assetsDir,
      prefix: '/assets/',
      decorateReply: true,
      maxAge: '7d',
      immutable: false,
    })
  }

  // 静态资源：APP 热更新 wgt 包（版本每次不同，不强缓存）
  if (config.wgtDir) {
    app.register(fastifyStatic, {
      root: config.wgtDir,
      prefix: '/wgt/',
      decorateReply: false,
      maxAge: '0',
    })
  }

  app.decorateRequest('user', null)

  // 全局可选鉴权：带有效 token 就挂 req.user（bootstrap 等登录/游客都能看的接口依赖它）
  app.addHook('preHandler', async (req) => {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
    if (token) req.user = await userByToken(token)
  })

  app.setNotFoundHandler((req, reply) => {
    if (req.url.startsWith('/api/')) return reply.code(404).send({ error: '接口不存在' })
    reply.code(404).send()
  })
  app.setErrorHandler((err, req, reply) => {
    req.log.error(err)
    reply.code(err.statusCode || 500).send({ error: err.statusCode ? err.message : '服务开小差了，稍后再试' })
  })

  registerRoutes(app)
  return app
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href

if (isMain) {
  const app = buildApp()
  app.listen({ port: config.port, host: config.host })
    .then(() => console.log(`super-agent-api listening on http://${config.host}:${config.port}`))
    .catch((e) => { console.error(e); process.exit(1) })
}
