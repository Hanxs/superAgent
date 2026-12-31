<template>
  <view class="home page-root">
    <view class="hd">
      <view class="hd-t">探员事务所</view>
      <view class="hd-s">{{ nickname ? nickname + ' · ' : '' }}本周新增 {{ weekCount }} 桩 · 已破 {{ solved.length }} 案</view>
    </view>

    <view v-for="g in groups" :key="g.key">
      <view class="sec-hd"><span class="sec-title">{{ g.title }}</span><text class="sec-more">{{ g.cases.length }} 话</text></view>
      <view
        v-for="c in g.cases" :key="c.key"
        class="card case-card" @tap="openCase(c)"
      >
        <image class="cc-cover" :src="c.cover" mode="aspectFill" />
        <view class="cc-body">
          <view class="cc-no">{{ c.no }}<text v-if="c.isWeek" class="wk">本周新增</text></view>
          <view class="cc-t">{{ c.title }}</view>
          <view class="cc-d">{{ c.desc }}</view>
          <view class="cc-meta">{{ c.diff }} {{ c.diffName }} · 约 {{ c.minutes }} 分钟 · {{ (c.cast || []).length }} 位当事人</view>
        </view>
        <view class="cc-state" :class="{ done: isSolved(c.key) }">{{ isSolved(c.key) ? '已破案' : '可调查' }}</view>
      </view>
    </view>

    <view class="home-note">全部案件由官方制作 · 仅限 18 周岁以上</view>
  </view>
</template>

<script>
import { request } from '../../api.js'

const GROUP_NAMES = { rain: '剧情系列 · 雨夜档案', oldtown: '第二季 · 旧城疑云', north: '番外篇 · 北境列车' }

export default {
  data: () => ({ groups: [], solved: [], nickname: '' }),
  onShow() {
    this.load()
  },
  computed: {
    weekCount() {
      return this.groups.flatMap((g) => g.cases).filter((c) => c.isWeek).length
    },
  },
  methods: {
    async load() {
      try {
        const r = await request('/api/bootstrap')
        const map = {}
        r.cases.forEach((c) => { (map[c.series] = map[c.series] || []).push(c) })
        this.groups = Object.entries(map).map(([k, cs]) => ({ key: k, title: GROUP_NAMES[k] || k, cases: cs }))
        this.solved = r.solved || []
        try {
          const me = await request('/api/auth/me')
          this.nickname = me.user.nickname
        } catch { /* 未登录由拦截器跳登录 */ }
      } catch (e) {
        if (String(e.message).includes('登录')) return
        uni.showToast({ title: e.message, icon: 'none' })
      }
    },
    isSolved(k) { return this.solved.some((s) => s.key === k) },
    openCase(c) {
      uni.navigateTo({ url: '/pages/case-detail/case-detail?key=' + c.key })
    },
  },
}
</script>

<style>
.home { padding: 16px 14px 30px; }
.hd { margin-bottom: 6px; }
.hd-t { font-size: 24px; font-weight: 800; letter-spacing: 2px; }
.hd-s { font-size: 12.5px; color: #6b7688; margin-top: 4px; }
.sec-more { font-size: 12px; color: #6b7688; }
.case-card { position: relative; display: flex; margin-bottom: 12px; }
.cc-cover { width: 118px; height: 96px; flex-shrink: 0; }
.cc-body { padding: 8px 10px; flex: 1; min-width: 0; }
.cc-no { font-size: 11px; color: #6b7688; }
.wk {
  display: inline-block; margin-left: 6px; font-size: 10px; color: #fff8ea;
  background: #b23a2e; border-radius: 4px; padding: 0 5px;
}
.cc-t { font-size: 16px; font-weight: 700; margin: 2px 0; }
.cc-d { font-size: 12px; color: #46536a; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.cc-meta { font-size: 11px; color: #6b7688; margin-top: 4px; }
.cc-state {
  position: absolute; right: 8px; top: 8px; font-size: 11px;
  border: 1px solid #16283c; border-radius: 999px; padding: 1px 8px; background: #fbf9f1;
}
.cc-state.done { background: #b23a2e; color: #fff8ea; border-color: #8f2a21; }
.home-note { text-align: center; font-size: 11px; color: #6b7688; margin-top: 18px; }
</style>
