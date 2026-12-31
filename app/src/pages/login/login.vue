<template>
  <view class="login">
    <view class="brand">
      <view class="brand-badge">探</view>
      <view class="brand-t">超级探员</view>
      <view class="brand-s">老街案卷 · 委托与裁决 · 侦探由你担任</view>
    </view>
    <view class="card form">
      <view class="f-row">
        <text class="f-k">手机号</text>
        <input class="f-in" type="number" maxlength="11" v-model="phone" placeholder="11 位手机号" />
      </view>
      <view class="f-row">
        <text class="f-k">验证码</text>
        <input class="f-in" type="number" maxlength="6" v-model="code" placeholder="短信验证码" />
        <button class="btn small" :disabled="counting" @tap="sendCode">{{ counting ? counting + 's' : '获取验证码' }}</button>
      </view>
      <button class="btn primary block" :disabled="!phone || !code" @tap="doLogin">登录 · 进入事务所</button>
      <view class="f-tip">开发态：任意手机号，验证码 {{ devCode || '246810' }}</view>
    </view>
  </view>
</template>

<script>
import { request, setToken } from '../../api.js'

export default {
  data: () => ({ phone: '', code: '', counting: 0, devCode: '', timer: null }),
  methods: {
    async sendCode() {
      if (!/^1\d{10}$/.test(this.phone)) return uni.showToast({ title: '手机号格式不对', icon: 'none' })
      try {
        const r = await request('/api/auth/code', { method: 'POST', body: { phone: this.phone } })
        if (r.devCode) this.devCode = r.devCode
        this.counting = 60
        this.timer = setInterval(() => { if (--this.counting <= 0) clearInterval(this.timer) }, 1000)
        uni.showToast({ title: '验证码已发送', icon: 'none' })
      } catch (e) { uni.showToast({ title: e.message, icon: 'none' }) }
    },
    async doLogin() {
      try {
        const r = await request('/api/auth/login', { method: 'POST', body: { phone: this.phone, code: this.code, platform: 'h5' } })
        setToken(r.token)
        uni.reLaunch({ url: '/pages/home/home' })
      } catch (e) { uni.showToast({ title: e.message, icon: 'none' }) }
    },
  },
  beforeUnmount() { clearInterval(this.timer) },
}
</script>

<style>
.login { padding: 60px 22px; }
.brand { text-align: center; margin-bottom: 34px; }
.brand-badge {
  width: 76px; height: 76px; margin: 0 auto 14px; border-radius: 14px;
  background: #16283c; color: #f3e6c4; font-size: 40px; line-height: 76px;
  font-family: 'Songti SC', serif;
  box-shadow: 5px 5px 0 rgba(22,40,60,.18);
}
.brand-t { font-size: 26px; font-weight: 800; letter-spacing: 4px; }
.brand-s { font-size: 13px; color: #6b7688; margin-top: 6px; }
.form { padding: 20px 16px; }
.f-row { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
.f-k { width: 52px; font-size: 14px; }
.f-in {
  flex: 1; border: 1.5px solid #16283c; border-radius: 8px; padding: 9px 12px;
  background: #fffdf6; font-size: 15px;
}
.btn.small { padding: 7px 12px; font-size: 13px; margin-left: 8px; }
.block { width: 100%; margin-top: 6px; }
.f-tip { text-align: center; font-size: 12px; color: #6b7688; margin-top: 14px; }
</style>
