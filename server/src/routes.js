import { authPreHandler, sendCode, loginByPhone, normalizePhone, publicUser } from './auth.js'
import { registerCaseRoutes } from './cases.js'
import { registerRunRoutes } from './runs.js'
import { registerAppUpdateRoutes } from './appupdate.js'
import { query, one } from './db.js'

export function registerRoutes(app) {
  app.get('/api/health', async () => {
    const row = await one(`SELECT 1 AS ok`)
    return { ok: row?.ok === 1, service: 'super-agent-api' }
  })

  app.post('/api/auth/code', async (req, reply) => {
    const phone = normalizePhone(req.body?.phone)
    if (!phone) return reply.code(400).send({ error: '手机号格式不对' })
    const r = await sendCode(phone)
    return { ok: true, devCode: r.devCode }
  })

  app.post('/api/auth/login', async (req, reply) => {
    const phone = normalizePhone(req.body?.phone)
    if (!phone) return reply.code(400).send({ error: '手机号格式不对' })
    const r = await loginByPhone(phone, req.body?.code, req.body?.platform)
    if (!r) return reply.code(400).send({ error: '验证码错误或已过期' })
    if (r.forbidden) return reply.code(403).send({ error: '账号不可用' })
    return { ok: true, token: r.token, user: publicUser(r.user) }
  })

  app.get('/api/auth/me', { preHandler: authPreHandler }, async (req) => {
    return { ok: true, user: publicUser(req.user) }
  })

  app.post('/api/auth/logout', { preHandler: authPreHandler }, async (req) => {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
    if (token) await query(`DELETE FROM auth_tokens WHERE token=?`, [token])
    return { ok: true }
  })

  registerCaseRoutes(app, authPreHandler)
  registerRunRoutes(app, authPreHandler)
  registerAppUpdateRoutes(app)
}
