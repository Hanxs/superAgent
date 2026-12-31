import mysql from 'mysql2/promise'
import { config } from './config.js'

export const pool = mysql.createPool({
  ...config.mysql,
  waitForConnections: true,
  // MySQL 9 默认 caching_sha2_password，非 SSL 连接需要允许取公钥
  allowPublicKeyRetrieval: true,
  connectionLimit: 8,
  queueLimit: 0,
  namedPlaceholders: true,
  timezone: '+08:00',
  dateStrings: ['DATE'],
  charset: 'utf8mb4',
})

export async function query(sql, params) {
  const [rows] = await pool.execute(sql, params)
  return rows
}

export async function one(sql, params) {
  const rows = await query(sql, params)
  return rows[0] || null
}

export async function withTransaction(run) {
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    const result = await run(conn)
    await conn.commit()
    return result
  } catch (e) {
    try { await conn.rollback() } catch { /* 忽略回滚失败 */ }
    throw e
  } finally {
    conn.release()
  }
}

export function genToken() {
  return Array.from({ length: 48 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('')
}

export function nowPlus(days, hours = 0, minutes = 0) {
  const d = new Date(Date.now() + ((days * 24 + hours) * 60 + minutes) * 60 * 1000 + 8 * 3600 * 1000)
  // 直接拼北京时间字符串入库（连接池不做字符串换算，别用 toISOString 的 UTC 值）
  return new Date(d.getTime()).toISOString().slice(0, 19).replace('T', ' ')
}
