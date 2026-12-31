<template>
  <view class="inv page-root" v-if="run">
    <!-- 顶栏：当前目标 + 线索本入口 -->
    <view class="topbar">
      <view class="obj"><text class="obj-k">当前目标</text><text class="obj-t">{{ currentObj }}</text></view>
      <view class="tb-btns">
        <view class="tb-btn" @tap="sheet = 'clues'">线索本 {{ run.discovered.size }}</view>
        <view class="tb-btn seal" @tap="goDeduce">提交推理</view>
      </view>
    </view>

    <!-- 场景切换 -->
    <view class="scene-tabs">
      <view
        v-for="(s, k) in scenes" :key="k"
        class="st-tab" :class="{ on: k === run.scene }" @tap="switchScene(k)"
      >{{ s.name }}</view>
    </view>

    <!-- 现场：热点就地图卡 -->
    <view class="stage">
      <image class="stage-img" :src="scene.img" mode="widthFix" @tap="closePop" />
      <view
        v-for="h in scene.hotspots" :key="h.id"
        class="hot" :style="{ left: h.x + '%', top: h.y + '%' }"
        @tap.stop="tapHot(h)"
      >
        <view class="hot-dot" :class="{ open: pop && pop.hot.id === h.id }" />
        <view class="hot-label">{{ h.label || (h.npc ? (run.npcs[h.npc] || {}).name : '') }}</view>

        <!-- 线索弹卡 -->
        <view v-if="pop && pop.hot.id === h.id && !pop.npc" class="pop" @tap.stop>
          <view class="pop-title">{{ popTitle }}</view>
          <view class="pop-meta">{{ popTime }} · {{ popSrc }}</view>
          <view class="pop-text">{{ popText }}</view>
          <view class="pop-btns">
            <button class="btn small ghost" @tap="skipClue">不是线索</button>
            <button class="btn small primary" @tap="keepClue">记入线索本</button>
          </view>
        </view>

        <!-- 人物对话弹卡 -->
        <view v-if="pop && pop.hot.id === h.id && pop.npc" class="pop" @tap.stop>
          <view class="pop-title">{{ popNpc.name }} · {{ popNpc.role }}</view>
          <view class="pop-text">{{ popNpc.intro }}</view>
          <view v-for="(t, i) in popNpc.topics" :key="i" class="topic" @tap="askTopic(i)">
            <view class="topic-q">问：{{ t.q }}</view>
            <view v-if="replyIdx === i" class="topic-r">{{ t.reply }}</view>
          </view>
          <view class="pop-btns"><button class="btn small ghost" @tap="closePop">结束对话</button></view>
        </view>
      </view>
    </view>
    <view class="stage-tip">划过亮点即可查看线索 · 点按可固定 · 人物点击可对话</view>

    <!-- 线索本 -->
    <view v-if="sheet === 'clues'" class="sheet-mask" @tap="sheet = null">
      <view class="sheet" @tap.stop>
        <view class="sheet-hd">线索本 · {{ run.discovered.size }} 条</view>
        <scroll-view scroll-y class="sheet-body">
          <view v-for="id in discoveredIds" :key="id" class="clue-item" :class="{ key: run.clues[id].key }">
            <view class="clue-t">{{ run.clues[id].title }} <text v-if="run.clues[id].key" class="key-tag">关键</text></view>
            <view class="clue-s">{{ run.clues[id].text }}</view>
            <view class="clue-m">{{ run.clues[id].time }} · {{ run.clues[id].src }}</view>
          </view>
          <view v-if="!discoveredIds.length" class="empty">还没有记入任何线索</view>
        </scroll-view>
        <button class="btn block" @tap="sheet = null">合上线索本</button>
      </view>
    </view>
  </view>
</template>

<script>
import { game, syncConflicts, queueSave } from '../../game/store.js'
import { assetUrl } from '../../api.js'

export default {
  data: () => ({ pop: null, replyIdx: -1, sheet: null }),
  computed: {
    run() { return game.run },
    scenes() {
      if (!game.run) return {}
      const s = { ...game.run.scenes }
      Object.keys(s).forEach((k) => { s[k] = { ...s[k], img: assetUrl(s[k].img) } })
      return s
    },
    scene() { return this.scenes[this.run?.scene] || { hotspots: [] } },
    currentObj() { return this.run?.obj?.[this.run?.scene] || '勘查现场，收集线索与证词' },
    discoveredIds() {
      return [...(this.run?.discovered || [])].sort((a, b) => (this.run.clues[b].key ? 1 : 0) - (this.run.clues[a].key ? 1 : 0))
    },
    popTitle() { return this.pop && this.pop.clue ? this.run.clues[this.pop.clue].title : '' },
    popText() { return this.pop && this.pop.clue ? this.run.clues[this.pop.clue].text : '' },
    popTime() { return this.pop && this.pop.clue ? this.run.clues[this.pop.clue].time : '' },
    popSrc() { return this.pop && this.pop.clue ? this.run.clues[this.pop.clue].src : '' },
    popNpc() { return this.pop && this.pop.npc ? this.run.npcs[this.pop.npc] : null },
  },
  methods: {
    switchScene(k) {
      this.run.scene = k
      this.closePop()
      queueSave()
    },
    tapHot(h) {
      if (this.pop && this.pop.hot.id === h.id) { this.closePop(); return }
      this.replyIdx = -1
      if (h.npc) {
        this.pop = { hot: h, npc: h.npc }
      } else {
        const first = (h.clues || [])[0]
        this.pop = { hot: h, clue: first }
      }
    },
    keepClue() {
      if (!this.pop || !this.pop.clue) return this.closePop()
      const r = this.run
      const isNew = !r.discovered.has(this.pop.clue)
      r.discovered.add(this.pop.clue)
      // 顺带把该热点上的其他线索一并记入（demo 中热点可挂多条）
      ;(this.pop.hot.clues || []).slice(1).forEach((id) => r.discovered.add(id))
      const built = syncConflicts()
      if (isNew || built.length) queueSave()
      built.forEach((c) => uni.showToast({ title: '推理链 · ' + c.title, icon: 'none', duration: 2200 }))
      this.closePop()
    },
    skipClue() { this.closePop() },
    askTopic(i) {
      this.replyIdx = i
      const t = this.popNpc.topics[i]
      if (t && t.clues && t.clues.length) {
        t.clues.forEach((id) => this.run.discovered.add(id))
        const built = syncConflicts()
        if (built.length) uni.showToast({ title: '推理链 · ' + built[0].title, icon: 'none', duration: 2200 })
        queueSave()
      }
    },
    closePop() { this.pop = null; this.replyIdx = -1 },
    goDeduce() { uni.navigateTo({ url: '/pages/deduce/deduce' }) },
  },
}
</script>

<style>
.inv { padding: 12px 12px 30px; min-height: 100vh; box-sizing: border-box; }
.topbar { display: flex; align-items: stretch; gap: 10px; margin-bottom: 10px; }
.obj {
  flex: 1; background: #16283c; color: #f3e6c4; border-radius: 8px;
  padding: 8px 12px; font-size: 12.5px; line-height: 1.6;
}
.obj-k { background: #b23a2e; border-radius: 4px; padding: 0 6px; font-size: 10.5px; margin-right: 7px; }
.tb-btns { display: flex; flex-direction: column; gap: 6px; justify-content: center; }
.tb-btn {
  border: 1.5px solid #16283c; border-radius: 8px; background: #fbf9f1;
  font-size: 12px; padding: 5px 12px; text-align: center; white-space: nowrap;
}
.tb-btn.seal { background: #b23a2e; color: #fff8ea; border-color: #8f2a21; }
.scene-tabs { display: flex; gap: 8px; margin-bottom: 10px; }
.st-tab {
  flex: 1; text-align: center; padding: 8px 0; border: 1.5px solid #16283c;
  border-radius: 8px; font-size: 13.5px; background: #fbf9f1;
}
.st-tab.on { background: #16283c; color: #f3e6c4; }
.stage { position: relative; border: 2px solid #16283c; border-radius: 10px; overflow: hidden; box-shadow: 4px 4px 0 rgba(22,40,60,.14); }
.stage-img { width: 100%; display: block; }
.hot { position: absolute; width: 0; height: 0; }
.hot-dot {
  position: absolute; left: -9px; top: -9px; width: 18px; height: 18px; border-radius: 50%;
  background: radial-gradient(circle, #ffe9a8 0%, #c9a25a 70%);
  border: 2px solid #16283c; box-shadow: 0 0 0 3px rgba(201,162,90,.35);
}
.hot-dot.open { background: radial-gradient(circle, #ffb3a8 0%, #b23a2e 70%); }
.hot-label {
  position: absolute; left: -40px; top: 12px; width: 80px; text-align: center;
  font-size: 10.5px; color: #fff8ea; background: rgba(22,40,60,.82);
  border-radius: 5px; padding: 2px 4px; white-space: nowrap;
}
.pop {
  position: absolute; left: -140px; top: 20px; width: 260px; z-index: 30;
  background: #fbf9f1; border: 2px solid #16283c; border-radius: 10px;
  box-shadow: 4px 4px 0 rgba(22,40,60,.22); padding: 11px 12px;
}
.pop-title { font-size: 14px; font-weight: 800; }
.pop-meta { font-size: 10.5px; color: #6b7688; margin: 3px 0 6px; }
.pop-text { font-size: 12.5px; line-height: 1.7; }
.pop-btns { display: flex; gap: 8px; margin-top: 10px; }
.btn.small { padding: 6px 12px; font-size: 12.5px; }
.topic { border-top: 1px dashed #c9c2b0; margin-top: 8px; padding-top: 7px; }
.topic-q { font-size: 12.5px; color: #16283c; font-weight: 600; }
.topic-r { font-size: 12.5px; color: #46536a; line-height: 1.65; margin-top: 4px; }
.stage-tip { text-align: center; font-size: 11px; color: #6b7688; margin-top: 8px; }
.sheet-mask { position: fixed; inset: 0; background: rgba(10,22,36,.5); z-index: 90; display: flex; align-items: flex-end; }
.sheet {
  width: 100%; background: #f3eee1; border-radius: 14px 14px 0 0; padding: 14px 14px 20px;
  max-height: 78vh; display: flex; flex-direction: column; box-sizing: border-box;
}
.sheet-hd { font-size: 16px; font-weight: 800; margin-bottom: 10px; }
.sheet-body { flex: 1; max-height: 56vh; }
.clue-item { background: #fbf9f1; border: 1.5px solid #16283c; border-radius: 8px; padding: 9px 12px; margin-bottom: 8px; }
.clue-item.key { border-color: #b23a2e; }
.clue-t { font-size: 14px; font-weight: 700; }
.key-tag { font-size: 10px; color: #fff8ea; background: #b23a2e; border-radius: 4px; padding: 0 5px; margin-left: 6px; }
.clue-s { font-size: 12.5px; line-height: 1.65; margin-top: 3px; }
.clue-m { font-size: 10.5px; color: #6b7688; margin-top: 4px; }
.empty { text-align: center; color: #6b7688; font-size: 13px; padding: 30px 0; }
.block { width: 100%; margin-top: 10px; }
</style>
