<template>
  <view class="comic page-root" v-if="run" @tap="next">
    <view class="comic-card card">
      <!-- 场景图页 -->
      <block v-if="page.img">
        <view class="art"><image class="art-img" :src="page.img" mode="aspectFill" /></view>
        <view class="cap"><text class="cap-label">{{ page.label }}</text><text class="cap-t">{{ page.cap }}</text></view>
      </block>

      <!-- 证人卡页 -->
      <block v-else-if="page.wit">
        <view class="art wit-art">
          <view v-for="(w, i) in page.wit" :key="i" class="wit-card">
            <view class="wit-name">{{ w[0] }}</view>
            <view class="wit-t">{{ w[1] }}</view>
          </view>
        </view>
        <view class="cap"><text class="cap-label">{{ page.label }}</text><text class="cap-t">{{ page.cap }}</text></view>
      </block>

      <!-- 正式委托页 -->
      <block v-else>
        <view class="brief">
          <view class="brief-k">正式委托 · {{ run.story.no || '' }}</view>
          <view class="brief-title">{{ run.story.title || '本案' }}</view>
          <view class="brief-p">{{ briefIntro }}</view>
          <view class="brief-sub">受托后请查明</view>
          <view class="brief-li" v-for="(t, i) in run.tasks.slice(0, 3)" :key="i">{{ i + 1 }}. {{ t }}</view>
        </view>
        <view class="cap commission-cap">
          <view class="seal">正式<br />委托</view>
          <view class="commission-copy">
            <view class="commission-k">探员函 · 请你接手</view>
            <view class="commission-t">{{ run.commission || '这桩案子交给你。' }}</view>
          </view>
        </view>
      </block>
    </view>

    <view class="dots">
      <text v-for="(p, i) in pages" :key="i" class="dot" :class="{ on: i === idx }" />
    </view>
    <view class="nav">
      <button v-if="idx > 0" class="btn ghost" @tap.stop="prev">上一格</button>
      <button class="btn primary" @tap.stop="next">{{ isLast ? '进入调查现场 →' : '下一格 →' }}</button>
    </view>
    <view class="foot">{{ idx + 1 }} / {{ pages.length }} · 点击画面或「下一格」继续</view>
  </view>
</template>

<script>
import { game } from '../../game/store.js'
import { assetUrl } from '../../api.js'

export default {
  data: () => ({ idx: 0 }),
  computed: {
    run() { return game.run },
    pages() {
      const r = game.run
      if (!r) return []
      const cs = r.comic.map((c) => ({ ...c, img: c.img ? assetUrl(c.img) : '' }))
      cs.push({ commission: true })
      return cs
    },
    page() { return this.pages[this.idx] || {} },
    isLast() { return this.idx >= this.pages.length - 1 },
    briefIntro() {
      return (game.run.intro || []).slice(0, 2).map((t) => String(t).replace(/<[^>]*>/g, '')).join(' ')
    },
  },
  methods: {
    next() {
      if (!this.isLast) { this.idx++; return }
      uni.redirectTo({ url: '/pages/investigate/investigate' })
    },
    prev() { if (this.idx > 0) this.idx-- },
  },
}
</script>

<style>
.comic { padding: 16px 14px; min-height: 100vh; }
.comic-card { display: flex; flex-direction: column; }
.art { width: 100%; height: 240px; background: #16283c; }
.art-img { width: 100%; height: 100%; }
.wit-art { padding: 14px; display: grid; gap: 10px; height: auto; box-sizing: border-box; }
.wit-card { background: #f1eddf; border: 1.5px solid #16283c; border-radius: 8px; padding: 9px 12px; }
.wit-name { font-size: 12px; font-weight: 700; color: #b23a2e; margin-bottom: 3px; }
.wit-t { font-size: 13.5px; line-height: 1.65; }
.cap { display: flex; gap: 9px; padding: 11px 13px; border-top: 1px solid #16283c; font-size: 13px; line-height: 1.7; }
.cap-label {
  flex-shrink: 0; background: #16283c; color: #f3e6c4; font-size: 11px;
  padding: 1px 8px; border-radius: 4px; height: fit-content;
}
.brief { padding: 16px 18px; background: linear-gradient(145deg, #f7f2e6, #e7e1d2); }
.brief-k { font-size: 12px; color: #b23a2e; font-weight: 700; }
.brief-title { font-size: 21px; font-weight: 800; margin: 4px 0 8px; }
.brief-p { font-size: 13px; line-height: 1.75; }
.brief-sub { font-size: 12px; font-weight: 700; margin-top: 10px; }
.brief-li { font-size: 12.5px; line-height: 1.8; color: #46536a; }
.commission-cap { display: flex; gap: 12px; }
.seal {
  width: 44px; height: 44px; border: 2px solid #b23a2e; color: #b23a2e;
  border-radius: 6px; font-size: 12px; font-weight: 800; display: flex;
  align-items: center; justify-content: center; text-align: center;
  transform: rotate(-6deg); flex-shrink: 0; line-height: 1.3;
}
.commission-k { font-size: 11px; color: #6b7688; }
.commission-t { font-size: 13.5px; line-height: 1.7; margin-top: 3px; }
.dots { display: flex; justify-content: center; gap: 6px; margin-top: 14px; }
.dot { width: 7px; height: 7px; border-radius: 50%; background: #c9c2b0; display: inline-block; }
.dot.on { background: #b23a2e; }
.nav { display: flex; gap: 10px; margin-top: 12px; }
.nav .btn { flex: 1; }
.foot { text-align: center; font-size: 11px; color: #6b7688; margin-top: 10px; }
</style>
