import { query, one, withTransaction } from './db.js'

// 一局游戏 = 一条 run。断线续玩：同案同用户 active 的 run 直接续。
// 收集的线索/场景进度存 JSON，前端整包上报（案情数据量小，够用且稳）。

function packClues(v) {
  if (!Array.isArray(v)) return []
  return [...new Set(v.filter(x => typeof x === 'string' && x.length <= 64))].slice(0, 200)
}

export function registerRunRoutes(app, authPreHandler) {
  // 开始/续玩
  app.post('/api/runs/start', { preHandler: authPreHandler }, async (req) => {
    const caseKey = String(req.body?.caseKey || '')
    const c = await one(`SELECT case_key FROM cases WHERE case_key=? AND status='open'`, [caseKey])
    if (!c) { const e = new Error('案件不存在'); e.statusCode = 404; throw e }
    let run = await one(
      `SELECT * FROM runs WHERE user_id=? AND case_key=? AND status='active' ORDER BY id DESC LIMIT 1`,
      [req.user.id, caseKey],
    )
    if (!run) {
      const r = await query(`INSERT INTO runs (user_id, case_key, scene, clues_json) VALUES (?, ?, '', '[]')`,
        [req.user.id, caseKey])
      run = await one(`SELECT * FROM runs WHERE id=?`, [r.insertId])
    }
    return { ok: true, runId: run.id, scene: run.scene, clues: safeList(run.clues_json), state: safeObj(run.state_json) }
  })

  // 存档
  app.post('/api/runs/save', { preHandler: authPreHandler }, async (req, reply) => {
    const runId = Number(req.body?.runId)
    const run = await one(`SELECT * FROM runs WHERE id=? AND user_id=? AND status='active'`, [runId, req.user.id])
    if (!run) return reply.code(404).send({ error: '对局不存在或已结束' })
    const scene = String(req.body?.scene || '').slice(0, 32)
    const clues = packClues(req.body?.clues)
    const state = req.body?.state && typeof req.body.state === 'object' ? req.body.state : {}
    await query(`UPDATE runs SET scene=?, clues_json=?, state_json=? WHERE id=?`,
      [scene, JSON.stringify(clues), JSON.stringify(state), runId])
    return { ok: true }
  })

  // 庭审结束：落结果 + 破案记录；run 置 finished
  app.post('/api/runs/finish', { preHandler: authPreHandler }, async (req, reply) => {
    const runId = Number(req.body?.runId)
    const run = await one(`SELECT * FROM runs WHERE id=? AND user_id=? AND status='active'`, [runId, req.user.id])
    if (!run) return reply.code(404).send({ error: '对局不存在或已结束' })
    const caseKey = run.case_key
    const accused = String(req.body?.accused || '').slice(0, 32)
    const verdict = req.body?.verdict === 'upheld' ? 'upheld' : 'rejected'
    const score = Math.max(0, Math.min(100, Number(req.body?.score) || 0))
    const detail = req.body?.detail && typeof req.body.detail === 'object' ? req.body.detail : {}

    await withTransaction(async (conn) => {
      await conn.execute(
        `INSERT INTO trial_results (run_id, user_id, case_key, accused, verdict, score, detail_json) VALUES (?,?,?,?,?,?,?)`,
        [runId, req.user.id, caseKey, accused, verdict, score, JSON.stringify(detail)],
      )
      if (verdict === 'upheld') {
        await conn.execute(
          `INSERT INTO solves (user_id, case_key, score) VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE score=GREATEST(score, VALUES(score))`,
          [req.user.id, caseKey, score],
        )
      }
      await conn.execute(`UPDATE runs SET status='finished', finished_at=NOW() WHERE id=?`, [runId])
    })
    return { ok: true, solved: verdict === 'upheld' }
  })

  // 我的破案进度
  app.get('/api/me/progress', { preHandler: authPreHandler }, async (req) => {
    const solved = (await query(`SELECT case_key, score, solved_at FROM solves WHERE user_id=? ORDER BY solved_at DESC`, [req.user.id]))
      .map(r => ({ key: r.case_key, score: r.score, at: r.solved_at }))
    const ratings = (await query(`SELECT case_key, score FROM ratings WHERE user_id=?`, [req.user.id]))
      .map(r => ({ key: r.case_key, score: r.score }))
    const activeRuns = (await query(`SELECT id, case_key, scene FROM runs WHERE user_id=? AND status='active'`, [req.user.id]))
      .map(r => ({ runId: r.id, caseKey: r.case_key, scene: r.scene }))
    return { ok: true, solved, ratings, activeRuns }
  })
}

function safeList(v) {
  if (Array.isArray(v)) return v
  if (typeof v === 'string') { try { const a = JSON.parse(v); return Array.isArray(a) ? a : [] } catch { return [] } }
  return []
}
function safeObj(v) {
  if (v && typeof v === 'object' && !Array.isArray(v)) return v
  if (typeof v === 'string') { try { const o = JSON.parse(v); return o && typeof o === 'object' ? o : {} } catch { return {} } }
  return {}
}
