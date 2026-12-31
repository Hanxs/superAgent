import { query, one } from './db.js'

function cardOf(row) {
  return {
    key: row.case_key,
    series: row.series,
    no: row.no,
    title: row.title,
    diff: row.diff,
    diffName: row.diff_name,
    minutes: row.minutes,
    char: row.char_tag,
    cover: row.cover,
    desc: row.summary,
    hook: row.hook,
    focus: row.focus,
    tip: row.tip,
    cast: safeJson(row.cast_json) || [],
    isWeek: !!row.is_week,
    status: row.status,
  }
}

function safeJson(v) {
  if (v == null) return null
  if (typeof v === 'object') return v
  try { return JSON.parse(v) } catch { return null }
}

export function registerCaseRoutes(app, authPreHandler) {
  // 首页聚合：系列 + 案件卡 + 我的进度（未登录可看列表，进度为空）
  app.get('/api/bootstrap', async (req) => {
    const rows = await query(`SELECT * FROM cases WHERE status='open' ORDER BY sort_no, id`)
    const cards = rows.map(cardOf)
    const solved = req.user
      ? (await query(`SELECT case_key, score FROM solves WHERE user_id=?`, [req.user.id])).map(r => ({ key: r.case_key, score: r.score }))
      : []
    const myRatings = req.user
      ? (await query(`SELECT case_key, score FROM ratings WHERE user_id=?`, [req.user.id])).map(r => ({ key: r.case_key, score: r.score }))
      : []
    return { ok: true, cases: cards, solved, myRatings }
  })

  // 案件完整玩法数据（线索/场景/人物/矛盾/庭审）
  app.get('/api/cases/:key', async (req, reply) => {
    const row = await one(`SELECT * FROM cases WHERE case_key=? AND status='open'`, [req.params.key])
    if (!row) return reply.code(404).send({ error: '案件不存在' })
    return { ok: true, card: cardOf(row), payload: safeJson(row.payload) }
  })

  // 评价（每用户每案一条，覆盖更新）
  app.post('/api/cases/:key/rate', { preHandler: authPreHandler }, async (req, reply) => {
    const row = await one(`SELECT id FROM cases WHERE case_key=?`, [req.params.key])
    if (!row) return reply.code(404).send({ error: '案件不存在' })
    const score = Math.max(1, Math.min(10, Number(req.body?.score) || 0))
    if (!score) return reply.code(400).send({ error: '缺少评分' })
    const comment = String(req.body?.comment || '').slice(0, 255)
    await query(
      `INSERT INTO ratings (user_id, case_key, score, comment) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE score=VALUES(score), comment=VALUES(comment)`,
      [req.user.id, req.params.key, score, comment],
    )
    return { ok: true }
  })
}
