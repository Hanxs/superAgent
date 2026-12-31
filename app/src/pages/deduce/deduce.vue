<template>
  <view class="deduce page-root" v-if="run">
    <view class="intro">
      <view class="it">提交指控</view>
      <view class="ip">
        指认责任人，再从查到的线索里勾选<b>当庭出示的证据</b>。法官只依据你勾选的证据裁决——查到但没提交的，法官看不到。
        你已建立 <b>{{ builtChains }}/{{ run.conflicts.length }}</b> 条推理链。
        <text v-if="builtChains < run.conflicts.length" class="warn">还有推理链没建立，得分会受影响。</text>
      </view>
    </view>

    <!-- 上次庭审退回提示 -->
    <view v-if="retryBanner" class="retry card">
      <view class="rb-hd">{{ retryBanner.tag }} · {{ retryBanner.who }}</view>
      <view class="rb-tip">{{ retryBanner.tip }}</view>
    </view>

    <view class="sec-hd"><text class="sec-title">1 · 指认责任人</text></view>
    <view
      v-for="s in run.suspects" :key="s.id"
      class="card suspect" :class="{ sel: run.suspect === s.id }" @tap="run.suspect = s.id"
    >
      <view class="sp-head"><text class="s-name">{{ s.name }}</text><text class="s-role">{{ s.role }}</text></view>
      <view class="s-quote">{{ s.quote }}</view>
    </view>

    <view class="sec-hd"><text class="sec-title">2 · 当庭证据</text><text class="sec-more">已发现 {{ allIds.length }} 条 · 上限 {{ run.evidenceLimit() }}</text></view>
    <view class="ev-limit"><b>庭审证据 {{ run.evidence.size }}/{{ run.evidenceLimit() }}</b> · 背景与误导信息也占证据位，只挑最能支撑结论的。</view>
    <view v-if="allIds.length" class="ev-list">
      <view v-for="id in allIds" :key="id" class="ev-item" @tap="toggleEv(id)">
        <view class="ev-check" :class="{ on: run.evidence.has(id) }">{{ run.evidence.has(id) ? '✓' : '' }}</view>
        <view class="ev-body">
          <view class="ev-t">{{ run.clues[id].title }}<text v-if="run.clues[id].key" class="key-tag">关键</text></view>
          <view class="ev-s">{{ run.clues[id].text.slice(0, 64) }}{{ run.clues[id].text.length > 64 ? '…' : '' }}</view>
        </view>
      </view>
    </view>
    <view v-else class="empty">还没有发现线索，回现场调查后再来</view>

    <view class="sec-hd"><text class="sec-title">3 · 信心程度</text></view>
    <view class="conf-row">
      <view v-for="v in [30, 60, 90]" :key="v" class="conf-btn" :class="{ on: run.confidence === v }" @tap="run.confidence = v">
        {{ v === 30 ? '试探' : v === 60 ? '较有把握' : '确信' }}
      </view>
    </view>

    <view class="sticky">
      <button class="btn ghost" @tap="back">继续调查</button>
      <button class="btn primary" :disabled="!run.suspect" @tap="submit">提起指控 · 进入庭审</button>
    </view>
  </view>
</template>

<script>
import { game } from '../../game/store.js'

export default {
  computed: {
    run() { return game.run },
    allIds() {
      return [...(this.run?.discovered || [])].sort((a, b) => (this.run.clues[b].key ? 1 : 0) - (this.run.clues[a].key ? 1 : 0))
    },
    builtChains() { return this.run?.conflictsBuilt.size || 0 },
    retryBanner() {
      const LT = this.run?.lastTrial
      if (!LT) return null
      const who = this.run.suspects.find((s) => s.id === LT.who)?.name || '——'
      if (LT.wrong) {
        return { tag: '上次庭审 · 指控被推翻', who: '你指控的是' + who, tip: LT.advice || '指控对象不对，回现场重新梳理。' }
      }
      const left = this.run.reqs.filter((rq) => !LT.evidence.some((id) => rq.clues.includes(id)))
      return {
        tag: '上次庭审 · 指控被推翻',
        who: left.length ? '还差 ' + left.length + ' 项证明' : '证据缺口已补齐',
        tip: left.length
          ? '法官采纳了辩方的反驳：' + left.map((r) => '「' + r.label + '」').join('；') + '尚未得到证明。'
          : '法官指出的缺口已能补上——勾选对应证据后重新提起指控。',
      }
    },
  },
  methods: {
    toggleEv(id) {
      const r = this.run
      if (r.evidence.has(id)) { r.evidence.delete(id); return }
      if (r.evidence.size >= r.evidenceLimit()) {
        uni.showToast({ title: '证据位已满，先取消别的证据', icon: 'none' })
        return
      }
      r.evidence.add(id)
    },
    back() { uni.navigateBack() },
    submit() {
      const r = this.run
      if (!r.suspect) return
      const t = r.startTrial()
      if (!t) return
      uni.navigateTo({ url: '/pages/trial/trial' })
    },
  },
}
</script>

<style>
.deduce { padding: 14px 14px 110px; }
.intro .it { font-size: 22px; font-weight: 800; }
.intro .ip { font-size: 13px; line-height: 1.75; color: #46536a; margin-top: 6px; }
.warn { color: #b23a2e; }
.retry { margin-top: 12px; padding: 10px 14px; border-left: 5px solid #b23a2e; }
.rb-hd { font-size: 13px; font-weight: 700; color: #b23a2e; }
.rb-tip { font-size: 12.5px; line-height: 1.7; margin-top: 4px; }
.suspect { margin-bottom: 10px; padding: 11px 13px; border-width: 2px; }
.suspect.sel { border-color: #b23a2e; background: #fdf3ef; }
.sp-head { display: flex; align-items: baseline; gap: 10px; }
.s-name { font-size: 16px; font-weight: 800; }
.s-role { font-size: 12px; color: #6b7688; }
.s-quote { font-size: 12.5px; color: #46536a; margin-top: 5px; line-height: 1.6; }
.sec-more { font-size: 12px; color: #6b7688; }
.ev-limit { font-size: 12px; color: #6b7688; background: #eee7d5; border-radius: 8px; padding: 8px 12px; margin-bottom: 10px; line-height: 1.6; }
.ev-item { display: flex; gap: 10px; background: #fbf9f1; border: 1.5px solid #16283c; border-radius: 8px; padding: 9px 12px; margin-bottom: 8px; }
.ev-check {
  width: 22px; height: 22px; border: 2px solid #16283c; border-radius: 6px;
  text-align: center; line-height: 20px; font-size: 14px; flex-shrink: 0; color: #fff8ea;
}
.ev-check.on { background: #b23a2e; border-color: #8f2a21; }
.ev-body { flex: 1; }
.ev-t { font-size: 13.5px; font-weight: 700; }
.key-tag { font-size: 10px; color: #fff8ea; background: #b23a2e; border-radius: 4px; padding: 0 5px; margin-left: 6px; }
.ev-s { font-size: 12px; color: #46536a; margin-top: 3px; line-height: 1.6; }
.empty { text-align: center; color: #6b7688; font-size: 13px; padding: 24px 0; }
.conf-row { display: flex; gap: 10px; }
.conf-btn { flex: 1; text-align: center; padding: 9px 0; border: 2px solid #16283c; border-radius: 8px; background: #fbf9f1; font-size: 14px; }
.conf-btn.on { background: #16283c; color: #f3e6c4; }
.sticky {
  position: fixed; left: 0; right: 0; bottom: 0; padding: 12px 14px 20px;
  background: #f3eee1; border-top: 1.5px solid #16283c; display: flex; gap: 10px;
}
.sticky .btn { flex: 1; }
</style>
