// 超级探员游戏引擎（从原型 demo v3.9 移植，纯 JS，Vue 页面调用）
// 数据结构：payload = { story, id, obj, clues, scenes, npcs, conflicts, suspects, reqs, trial, comic, commission, tasks, intro, tip, truthHTML? }

export function createRun(payload) {
  const clues = payload.clues || {}
  const conflicts = payload.conflicts || []
  const reqs = payload.reqs || []
  const suspects = payload.suspects || []
  const trial = payload.trial || {}

  // v1：单一侦探角色 = 全量线索/矛盾（demo 的多角色线索子集暂不启用）
  const allIds = Object.keys(clues)

  return {
    caseKey: payload.id || payload.story?.id,
    story: payload.story || {},
    clues,
    scenes: payload.scenes || {},
    npcs: payload.npcs || {},
    conflicts,
    suspects,
    reqs,
    trial,
    comic: payload.comic || [],
    obj: payload.obj || {},
    intro: payload.intro || [],
    commission: payload.commission || '',
    tasks: payload.tasks || [],
    truthHTML: payload.truthHTML || '',

    // 运行时状态
    scene: Object.keys(payload.scenes || {})[0] || '',
    discovered: new Set(),
    readClues: new Set(), // 已看过的线索卡
    conflictsBuilt: new Set(),
    suspect: null,
    evidence: new Set(),
    confidence: 60,
    trialCount: 0,
    trial: null,
    lastTrial: null,
    result: null,
    finished: false,
    talkNpc: null, // 当前对话 NPC id
    talkTopic: 0,

    // —— 语义与 demo 一致的助手 ——
    clueTotal: allIds.length,
    keyClues() { return allIds.filter((id) => clues[id].key) },
    chains() {
      return conflicts.filter((c) => this.conflictsBuilt.has(c.id) || this.discovered.has(c.a) && this.discovered.has(c.b))
    },
    evidenceLimit() { return Math.max(4, reqs.length * 2) },
    trialGaps() {
      if (this.suspect !== trial.truth) return null
      return reqs.filter((rq) => ![...this.evidence].some((id) => rq.clues.includes(id))).map((rq) => rq.id)
    },
    prosecutionReply() {
      const evs = []; const seen = new Set(); const parts = []
      let proved = 0
      reqs.forEach((rq) => {
        const hit = [...this.evidence].filter((id) => rq.clues.includes(id) && clues[id])
        if (hit.length) {
          proved++
          parts.push(rq.atk)
          hit.forEach((id) => { if (!seen.has(id)) { seen.add(id); evs.push(clues[id].title) } })
        } else {
          parts.push(rq.gap)
        }
      })
      const all = proved === reqs.length
      const lines = [trial.replyOpen || '控方回应。', ...parts, all ? (trial.replyCloseAll || '指控成立。') : (trial.replyCloseGap || '证据不足。')]
      return { text: lines.join(''), lines, evs, all }
    },
    // 提起指控 → 生成庭审对白
    startTrial() {
      if (!this.suspect) return null
      const who = this.suspect
      const lines = [{ who: 'judge', text: trial.open || '本庭开庭。请控方陈述。' }]
      let verdict = 'overturned'; let gaps = []; let advice = ''; let wrong = false
      const g0 = this.trialGaps()
      if (g0 === null) {
        wrong = true
        const w = (trial.wrong && (trial.wrong[who] || Object.values(trial.wrong)[0])) || {
          rebuttal: '「我没有做过这件事，指控对象不是正确的人。」',
          reply: '证据与被指控人之间缺少直接关联。',
          judge: '指控被驳回：现有证据不能证明被指控人实施了本案行为。',
          advice: '指控对象不对。回到现场，重新梳理谁有机会、有手法、有动机。',
        }
        lines.push({ who, text: w.rebuttal, btn: '让被指控人答辩 →' })
        lines.push({ who: 'you', text: w.reply, btn: '控方回应 →' })
        lines.push({ who: 'judge', text: w.judge, btn: '请法官裁决 →' })
        advice = w.advice || ''
      } else {
        gaps = g0
        const rp = this.prosecutionReply()
        const body = (trial.denial || '') + (gaps.length ? gaps.map((id) => (trial.gapPart && trial.gapPart[id]) || '').join('') : '')
        lines.push({ who, text: '「' + body + '」', btn: '让被指控人答辩 →' })
        lines.push({ who: 'you', text: rp.text, parts: rp.lines, evs: rp.evs, btn: '控方回应 · 出示证据 →' })
        if (gaps.length) {
          lines.push({ who: 'judge', text: (trial.overturn && trial.overturn(gaps)) || '部分证明未闭合，指控被推翻。', btn: '请法官裁决 →' })
        } else {
          verdict = 'upheld'
          lines.push({ who: 'judge', text: trial.upholdCheck || '请法官核对证据。', btn: '请法官核对证据 →' })
          const caught = (trial.caught && this.discovered.has(trial.caught.clue) && trial.caught.text)
            || trial.caughtConfess || trial.caughtCalm || '被指控人沉默了。'
          lines.push({ who, text: caught, btn: '看被指控人的反应 →' })
          lines.push({ who: 'judge', text: trial.upholdFinal || '指控成立。', btn: '请法官宣判 →' })
        }
      }
      this.trialCount++
      this.trial = { who, truth: trial.truth, lines, shown: 1, verdict, gaps, wrong, advice, count: this.trialCount, evidence: [...this.evidence], conf: this.confidence }
      if (verdict === 'overturned') {
        this.lastTrial = { who: this.trial.who, gaps: gaps.slice(), wrong, advice, evidence: [...this.evidence] }
      }
      return this.trial
    },
    calcScore() {
      const correctSuspect = this.suspect === trial.truth
      const sConclusion = correctSuspect ? 40 : 0
      const keys = this.keyClues()
      const hitKey = [...this.evidence].filter((id) => keys.includes(id)).length
      const sEvidence = keys.length ? Math.round((30 * hitKey) / keys.length) : 30
      const chainsTotal = conflicts.length
      const chains = this.chains().length
      const sLogic = chainsTotal ? Math.round((20 * chains) / chainsTotal) : 20
      const sExplore = Math.round((10 * this.discovered.size) / (allIds.length || 1))
      return {
        total: sConclusion + sEvidence + sLogic + sExplore,
        sConclusion, sEvidence, sLogic, sExplore,
        correctSuspect, hitKey, keyTotal: keys.length, chains, chainsTotal,
        clues: this.discovered.size, clueTotal: allIds.length,
      }
    },
  }
}

// 庭审证据用途标注（demo evidenceUse 的简化版：是否被证明链引用）
export function evidenceUse(run, id) {
  const inReq = run.reqs.some((rq) => rq.clues.includes(id))
  return { kind: inReq ? 'core' : 'plain', label: inReq ? '可支撑证明链' : '背景材料' }
}
