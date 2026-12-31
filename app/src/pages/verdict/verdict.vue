<template>
  <view class="verdict page-root" v-if="run && run.result">
    <view class="head">
      <view class="vk">真相复盘 · {{ run.story.no }}</view>
      <view class="vt">{{ run.story.title }}</view>
      <view class="vs">{{ run.result.correctSuspect ? '指控成立 · 本案告破' : '指控对象有误 · 真相另有人' }}</view>
    </view>

    <view class="card score-card">
      <view class="score-total">{{ run.result.total }}<text class="score-unit">/100</text></view>
      <view class="score-row"><text>结论正确</text><text>{{ run.result.sConclusion }}/40</text></view>
      <view class="score-row"><text>关键证据（{{ run.result.hitKey }}/{{ run.result.keyTotal }}）</text><text>{{ run.result.sEvidence }}/30</text></view>
      <view class="score-row"><text>推理链（{{ run.result.chains }}/{{ run.result.chainsTotal }}）</text><text>{{ run.result.sLogic }}/20</text></view>
      <view class="score-row"><text>探索度（{{ run.result.clues }}/{{ run.result.clueTotal }}）</text><text>{{ run.result.sExplore }}/10</text></view>
    </view>

    <view class="card truth-card">
      <view class="tc-k">真相</view>
      <rich-text class="truth" :nodes="truthHTML"></rich-text>
    </view>

    <view class="card rate-card">
      <view class="tc-k">给这桩案子打个分</view>
      <view class="stars">
        <text v-for="i in 10" :key="i" class="star" :class="{ on: i <= rating }" @tap="rating = i">★</text>
        <text class="star-n">{{ rating }}/10</text>
      </view>
      <button class="btn primary block" @tap="submitRate">提交评价</button>
    </view>

    <button class="btn block" @tap="backHome">返回事务所</button>
  </view>
</template>

<script>
import { game } from '../../game/store.js'
import { request } from '../../api.js'

export default {
  data: () => ({ rating: 8 }),
  computed: {
    run() { return game.run },
    truthHTML() {
      const r = game.run
      if (r.truthHTML) return String(r.truthHTML)
      const t = r.suspects.find((s) => s.id === r.trial.truth)
      return '<b>真凶：' + (t ? t.name : '——') + '。</b>' + (r.intro?.[1] || '')
    },
  },
  methods: {
    async submitRate() {
      try {
        await request('/api/cases/' + game.run.caseKey + '/rate', { method: 'POST', body: { score: this.rating } })
        uni.showToast({ title: '评价已提交', icon: 'success' })
      } catch (e) { uni.showToast({ title: e.message, icon: 'none' }) }
    },
    backHome() { uni.reLaunch({ url: '/pages/home/home' }) },
  },
}
</script>

<style>
.verdict { padding: 16px 14px 40px; }
.head { text-align: center; margin-bottom: 14px; }
.vk { font-size: 12px; color: #b23a2e; font-weight: 700; }
.vt { font-size: 24px; font-weight: 800; margin: 4px 0; }
.vs { font-size: 13px; color: #46536a; }
.score-card { padding: 14px 16px; margin-bottom: 12px; text-align: center; }
.score-total { font-size: 44px; font-weight: 800; color: #b23a2e; }
.score-unit { font-size: 16px; color: #6b7688; }
.score-row { display: flex; justify-content: space-between; font-size: 13px; color: #46536a; margin-top: 7px; }
.truth-card { padding: 13px 16px; margin-bottom: 12px; }
.tc-k { font-size: 14px; font-weight: 800; margin-bottom: 6px; }
.truth { font-size: 13.5px; line-height: 1.8; }
.rate-card { padding: 13px 16px; margin-bottom: 14px; }
.stars { display: flex; align-items: center; gap: 3px; margin: 8px 0 12px; }
.star { font-size: 22px; color: #c9c2b0; }
.star.on { color: #c9a25a; }
.star-n { font-size: 13px; color: #6b7688; margin-left: 8px; }
.block { width: 100%; }
</style>
