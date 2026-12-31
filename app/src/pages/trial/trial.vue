<template>
  <view class="trial page-root" v-if="T">
    <view class="head">
      <view class="tk">当庭裁决 · 第 {{ T.count }} 次开庭</view>
      <view class="tw">你指控的是 {{ accusedName }}</view>
    </view>

    <view class="bubbles">
      <view v-for="(ln, i) in shown" :key="i" class="say" :class="'n-' + ln.who">
        <image class="say-av" :src="avatarOf(ln.who)" />
        <view class="say-body">
          <view class="say-k">{{ labelOf(ln) }}</view>
          <view class="say-t">
            <view v-for="(p, j) in lineParts(ln)" :key="j" class="say-p">{{ p }}</view>
          </view>
          <view v-if="ln.evs && ln.evs.length" class="say-evs">
            <text class="se-k">当庭出示</text>
            <text v-for="(e, j) in ln.evs" :key="j" class="se-ev">{{ e }}</text>
          </view>
        </view>
      </view>
    </view>

    <view class="bar">
      <template v-if="!allShown">
        <button class="btn primary block" @tap="more">{{ currentBtn }}</button>
      </template>
      <template v-else>
        <block v-if="T.verdict === 'upheld'">
          <button class="btn primary block" @tap="toVerdict">查看复盘 →</button>
        </block>
        <block v-else>
          <view class="overturn">
            <view class="ov-t">指控被当庭推翻</view>
            <view class="ov-s">{{ T.advice || '补上证据缺口，或重新指认责任人。' }}</view>
          </view>
          <button class="btn primary block" @tap="backInvestigate">返回现场补充证据 →</button>
        </block>
      </template>
    </view>
  </view>
</template>

<script>
import { game, queueSave } from '../../game/store.js'
import { assetUrl, request } from '../../api.js'

export default {
  computed: {
    T() { return game.run?.trial },
    shown() { return this.T?.lines.slice(0, this.T.shown) || [] },
    allShown() { return this.T && this.T.shown >= this.T.lines.length },
    currentBtn() {
      // 按钮描述「下一句」的动作（与 demo 一致）
      const nxt = this.T?.lines?.[this.T.shown]
      return nxt?.btn || '继续 →'
    },
    accusedName() {
      const s = game.run?.suspects.find((x) => x.id === this.T?.who)
      return s?.name || ''
    },
  },
  methods: {
    avatarOf(who) {
      if (who === 'judge') return assetUrl('assets/role_judge.png')
      if (who === 'you') return assetUrl('assets/role_reporter.png')
      return assetUrl(game.run?.npcs?.[who]?.img || '')
    },
    labelOf(ln) {
      if (ln.who === 'judge') return '主审法官 · 裁判'
      if (ln.who === 'you') return (ln.evs ? '你 · 控方答辩' : '你 · 控方')
      return game.run.npcs?.[ln.who]?.name || '被指控人'
    },
    lineParts(ln) {
      return ln.parts && ln.parts.length ? ln.parts : [ln.text]
    },
    more() {
      if (this.T.shown < this.T.lines.length) this.T.shown++
    },
    async toVerdict() {
      const r = game.run
      r.result = r.calcScore()
      r.finished = true
      try {
        await request('/api/runs/finish', {
          method: 'POST',
          body: {
            runId: game.runId,
            accused: r.suspect,
            verdict: 'upheld',
            score: r.result.total,
            detail: { chains: r.result.chains, clues: r.result.clues, evidence: [...r.evidence] },
          },
        })
      } catch (e) { /* 结果本地已生成，网络失败不打断复盘 */ }
      uni.redirectTo({ url: '/pages/verdict/verdict' })
    },
    backInvestigate() {
      queueSave()
      uni.navigateBack({ delta: 2 })
    },
  },
}
</script>

<style>
.trial { padding: 14px 14px 120px; min-height: 100vh; box-sizing: border-box; }
.head { margin-bottom: 12px; }
.tk { font-size: 12px; color: #b23a2e; font-weight: 700; }
.tw { font-size: 20px; font-weight: 800; margin-top: 3px; }
.say { display: flex; gap: 10px; margin-bottom: 12px; }
.say-av { width: 40px; height: 40px; border-radius: 8px; border: 1.5px solid #16283c; flex-shrink: 0; background: #eee7d5; }
.say-body { flex: 1; background: #fbf9f1; border: 1.5px solid #16283c; border-radius: 10px; padding: 9px 12px; }
.n-you .say-body { background: #efe6d3; }
.n-judge .say-body { border-color: #8f2a21; }
.say-k { font-size: 11px; color: #6b7688; margin-bottom: 3px; }
.say-p { font-size: 13.5px; line-height: 1.7; }
.say-evs { margin-top: 7px; display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
.se-k { font-size: 10.5px; color: #6b7688; }
.se-ev { font-size: 11px; border: 1px solid #16283c; border-radius: 999px; padding: 1px 8px; background: #f1eddf; }
.bar { position: fixed; left: 0; right: 0; bottom: 0; padding: 12px 14px 22px; background: #f3eee1; border-top: 1.5px solid #16283c; }
.block { width: 100%; }
.overturn { background: #fdf3ef; border: 1.5px solid #b23a2e; border-radius: 8px; padding: 10px 14px; margin-bottom: 10px; }
.ov-t { font-size: 14px; font-weight: 800; color: #b23a2e; }
.ov-s { font-size: 12.5px; color: #46536a; margin-top: 4px; line-height: 1.6; }
</style>
