<template>
  <view class="detail page-root" v-if="card">
    <image class="cover" :src="card.cover" mode="aspectFill" />
    <view class="head">
      <view class="kicker">{{ card.no }} · {{ seriesName }}</view>
      <view class="title">{{ card.title }}</view>
      <view class="meta">{{ card.diff }} {{ card.diffName }} · 约 {{ card.minutes }} 分钟 · {{ card.focus }}</view>
    </view>

    <view class="card sec">
      <view class="sec-k">案情速览</view>
      <view class="sec-p">{{ card.desc }}</view>
      <view class="hook"><text class="hook-k">疑点</text>{{ card.hook }}</view>
    </view>

    <view class="card sec" v-if="(card.cast || []).length">
      <view class="sec-k">当事人</view>
      <view class="cast"><text v-for="(p, i) in card.cast" :key="i" class="tag">{{ p }}</text></view>
    </view>

    <view class="card sec" v-if="card.tip">
      <view class="sec-k">内容提示</view>
      <view class="sec-p muted">{{ card.tip }}</view>
    </view>

    <view class="cta-wrap">
      <button class="btn primary block" @tap="accept">接受委托 · 开始调查 →</button>
      <button class="btn ghost block" @tap="backHome">返回事务所</button>
    </view>
  </view>
</template>

<script>
import { request } from '../../api.js'
import { startGame } from '../../game/store.js'

const SERIES_NAMES = { rain: '雨夜档案', oldtown: '旧城疑云', north: '北境列车' }

export default {
  data: () => ({ card: null, payload: null, key: '' }),
  onLoad(q) { this.key = q.key },
  onShow() { this.load() },
  computed: {
    seriesName() { return SERIES_NAMES[this.card?.series] || '' },
  },
  methods: {
    async load() {
      try {
        const r = await request('/api/cases/' + this.key)
        this.card = r.card
        this.payload = r.payload
      } catch (e) { uni.showToast({ title: e.message, icon: 'none' }) }
    },
    async accept() {
      try {
        const r = await request('/api/runs/start', { method: 'POST', body: { caseKey: this.key } })
        startGame(this.payload, this.card, r.runId)
        uni.navigateTo({ url: '/pages/comic/comic' })
      } catch (e) { uni.showToast({ title: e.message, icon: 'none' }) }
    },
    backHome() { uni.navigateBack() },
  },
}
</script>

<style>
.detail { padding-bottom: 40px; }
.cover { width: 100%; height: 210px; display: block; }
.head { padding: 14px 16px 4px; }
.kicker { font-size: 12px; color: #b23a2e; font-weight: 700; }
.title { font-size: 23px; font-weight: 800; margin: 4px 0 6px; }
.meta { font-size: 12.5px; color: #6b7688; }
.sec { margin: 12px 14px 0; padding: 12px 14px; }
.sec-k { font-size: 13px; font-weight: 700; margin-bottom: 6px; }
.sec-p { font-size: 14px; line-height: 1.7; }
.sec-p.muted { color: #6b7688; font-size: 12.5px; }
.hook { margin-top: 8px; font-size: 13px; line-height: 1.7; color: #46536a; }
.hook-k {
  display: inline-block; background: #16283c; color: #f3e6c4; font-size: 11px;
  padding: 0 7px; border-radius: 4px; margin-right: 7px;
}
.cast { display: flex; flex-wrap: wrap; gap: 6px; }
.cta-wrap { padding: 18px 16px 0; display: grid; gap: 10px; }
.block { width: 100%; }
</style>
