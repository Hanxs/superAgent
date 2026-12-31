import { config } from './config.js'
import { query, one, genToken, nowPlus } from './db.js'

const PHONE_RE = /^1\d{10}$/

export function normalizePhone(raw) {
  const p = String(raw || '').replace(/\D/g, '')
  return PHONE_RE.test(p) ? p : null
}

// 发验证码：生产接 SMS 通道；当前一律落库，dev 态固定码由前端提示
export async function sendCode(phone) {
  const code = config.devAuthCodeEnabled ? config.devAuthCode : String(Math.floor(100000 + Math.random() * 900000))
  await query(
    `INSERT INTO auth_codes (phone, code, purpose, expires_at) VALUES (?, ?, 'login', ?)`,
    [phone, code, nowPlus(0, 0, config.codeTtlMinutes)],
  )
  // TODO: 接入 SMS 通道后在这里下发，同时关闭 DEV_AUTH_CODE
  return { ok: true, devCode: config.devAuthCodeEnabled ? code : undefined }
}

export async function verifyCode(phone, code) {
  const row = await one(
    `SELECT * FROM auth_codes WHERE phone=? AND code=? AND purpose='login' AND used_at IS NULL AND expires_at > NOW()
     ORDER BY id DESC LIMIT 1`,
    [phone, String(code || '').trim()],
  )
  if (!row) return false
  await query(`UPDATE auth_codes SET used_at=NOW() WHERE id=?`, [row.id])
  return true
}

export async function loginByPhone(phone, code, platform) {
  if (!(await verifyCode(phone, code))) return null
  let user = await one(`SELECT * FROM users WHERE phone=?`, [phone])
  if (!user) {
    const r = await query(`INSERT INTO users (phone, nickname) VALUES (?, ?)`, [phone, '探员' + phone.slice(-4)])
    user = await one(`SELECT * FROM users WHERE id=?`, [r.insertId])
  } else if (user.status !== 1) {
    return { forbidden: true }
  }
  const token = genToken()
  await query(`INSERT INTO auth_tokens (token, user_id, platform, expires_at) VALUES (?, ?, ?, ?)`,
    [token, user.id, platform || 'h5', nowPlus(config.tokenTtlDays)])
  return { user, token }
}

export async function userByToken(token) {
  if (!token) return null
  const row = await one(
    `SELECT u.* FROM auth_tokens t JOIN users u ON u.id=t.user_id
     WHERE t.token=? AND t.expires_at > NOW() AND u.status=1`,
    [token],
  )
  return row || null
}

// Fastify 预处理：req.user 已由全局可选鉴权挂好；这里只挡未登录
export async function authPreHandler(req) {
  if (!req.user) {
    const e = new Error('请先登录')
    e.statusCode = 401
    throw e
  }
}

export function publicUser(u) {
  return { id: u.id, phone: u.phone, nickname: u.nickname, avatar: u.avatar }
}
