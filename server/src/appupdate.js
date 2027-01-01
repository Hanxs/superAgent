// APP 热更新：版本检查（客户端）+ 发布/回滚（管理端）
import { query, one } from './db.js'
import { config } from './config.js'

function parseCode(v) {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
}

function pub(row) {
  if (!row) return null
  return {
    versionName: row.version_name,
    versionCode: row.version_code,
    wgtUrl: row.wgt_url,
    apkUrl: row.apk_url,
    force: !!row.is_force,
    minCode: row.min_code,
    notes: row.notes,
  }
}

// 客户端检查：GET /api/app/version?platform=android&versionCode=1
export function registerAppUpdateRoutes(app) {
  app.get('/api/app/version', async (req) => {
    const platform = (req.query?.platform || 'android').toLowerCase()
    const clientCode = parseCode(req.query?.versionCode)
    const row = await one(
      `SELECT * FROM app_versions WHERE platform=? AND status='online' ORDER BY version_code DESC LIMIT 1`,
      [platform],
    )
    const latest = pub(row)
    const update = !!latest && clientCode > 0 && latest.versionCode > clientCode
    const force = update && (latest.force || clientCode < latest.minCode)
    return { ok: true, update, force, latest }
  })

  // 发布新版本（管理端，x-admin-key 鉴权）
  app.post('/api/app/version', async (req, reply) => {
    const key = req.headers['x-admin-key'] || ''
    if (!config.adminKey || key !== config.adminKey) {
      return reply.code(403).send({ error: '管理密钥不对' })
    }
    const b = req.body || {}
    const versionCode = parseCode(b.versionCode)
    if (!b.versionName || !versionCode) {
      return reply.code(400).send({ error: '需要 versionName 和 versionCode' })
    }
    const platform = (b.platform || 'android').toLowerCase()
    await query(
      `INSERT INTO app_versions (platform, version_name, version_code, wgt_url, apk_url, is_force, min_code, notes, status)
       VALUES (?,?,?,?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE wgt_url=VALUES(wgt_url), apk_url=VALUES(apk_url),
         is_force=VALUES(is_force), min_code=VALUES(min_code), notes=VALUES(notes), status=VALUES(status)`,
      [
        platform,
        String(b.versionName).slice(0, 16),
        versionCode,
        String(b.wgtUrl || '').slice(0, 255),
        String(b.apkUrl || '').slice(0, 255),
        b.force ? 1 : 0,
        parseCode(b.minCode),
        String(b.notes || '').slice(0, 500),
        b.status === 'offline' ? 'offline' : 'online',
      ],
    )
    const row = await one(`SELECT * FROM app_versions WHERE platform=? AND version_code=?`, [platform, versionCode])
    return { ok: true, version: pub(row) }
  })
}
