// 当前对局的全局状态（简易 store，非持久化；进度由服务端 runs 表存档）
import { reactive } from 'vue'
import { request } from '../api.js'
import { createRun } from './engine.js'

export const game = reactive({
  payload: null, // 案件完整数据
  card: null,    // 案件卡（列表信息）
  runId: 0,
  run: null,     // engine.createRun 的实例（reactive 包裹）
})

export function startGame(payload, card, runId) {
  game.payload = payload
  game.card = card
  game.runId = runId
  game.run = reactive(createRun(payload))
  // dev 调试出口
  if (typeof window !== 'undefined') window.__game = game
}

// 收集线索后的联动：自动建立满足 a+b 的推理链
export function syncConflicts() {
  const r = game.run
  if (!r) return []
  const built = []
  r.conflicts.forEach((c) => {
    if (!r.conflictsBuilt.has(c.id) && r.discovered.has(c.a) && r.discovered.has(c.b)) {
      r.conflictsBuilt.add(c.id)
      built.push(c)
    }
  })
  return built
}

// 进度存档（防抖 1.2s）
export function queueSave() {
  const r = game.run
  if (!r || !game.runId) return
  clearTimeout(game.saveTimer)
  game.saveTimer = setTimeout(() => {
    request('/api/runs/save', {
      method: 'POST',
      body: {
        runId: game.runId,
        scene: r.scene,
        clues: [...r.discovered],
        state: { evidence: [...r.evidence], conflicts: [...r.conflictsBuilt], suspect: r.suspect },
      },
    }).catch(() => {})
  }, 1200)
}
