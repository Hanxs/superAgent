// APP 热更新检查（仅 App 端生效；H5/小程序编译时这段逻辑不执行）
// 流程：启动 → GET /api/app/version 比对 versionCode → 弹窗（强制/可选）
//      → 下载 wgt → plus.runtime.install 静默安装 → 重启进入新版
import { request } from '../api.js'

// App 端 API 地址：打包时改成服务器域名（H5 同源不受影响）
const APP_API_BASE = '' // 例：'https://api.superagent.example.com'

function getAppVersion() {
  return new Promise((resolve) => {
    plus.runtime.getProperty(plus.runtime.appid, (info) => {
      resolve({
        versionName: info.version || '',
        versionCode: Number(info.versionCode) || 0,
      })
    })
  })
}

function downloadAndInstall(wgtUrl, onProgress) {
  return new Promise((resolve, reject) => {
    const task = uni.downloadFile({
      url: wgtUrl.startsWith('http') ? wgtUrl : APP_API_BASE + wgtUrl,
      success: (res) => {
        if (res.statusCode !== 200) return reject(new Error('下载失败 ' + res.statusCode))
        plus.runtime.install(res.tempFilePath, { force: false }, () => resolve(true), (e) => reject(new Error(e || '安装失败')))
      },
      fail: (e) => reject(new Error(e.errMsg || '下载失败')),
    })
    if (onProgress && task && task.onProgressUpdate) {
      task.onProgressUpdate((p) => onProgress(p.progress))
    }
  })
}

export function checkUpdate() {
  // #ifdef APP-PLUS
  return getAppVersion()
    .then((cur) => request(`/api/app/version?platform=${uni.getSystemInfoSync().platform === 'ios' ? 'ios' : 'android'}&versionCode=${cur.versionCode}`, { base: APP_API_BASE }))
    .then((r) => {
      if (!r || !r.update || !r.latest) return
      const { versionName, wgtUrl, apkUrl, force, notes } = r.latest
      const tips = (notes || '修复已知问题，体验更顺畅。')
      if (force) {
        uni.showModal({
          title: '发现新版本 v' + versionName,
          content: tips + '\n（本版本为必需更新）',
          showCancel: false,
          confirmText: '立即更新',
          success: () => doUpdate(r, true),
        })
      } else {
        uni.showModal({
          title: '发现新版本 v' + versionName,
          content: tips,
          cancelText: '下次再说',
          confirmText: '立即更新',
          success: (res) => { if (res.confirm) doUpdate(r, false) },
        })
      }
    })
    .catch(() => {}) // 静默失败：检查更新不打断进入游戏
  // #endif
}

function doUpdate(r, forced) {
  const { versionName, wgtUrl, apkUrl, force } = r.latest
  // 原生模块变更（整包）：引导去下载 apk / 商店，wgt 装不动
  if (apkUrl && !wgtUrl) {
    if (plus.os.name === 'Android') {
      plus.runtime.openURL(apkUrl)
      if (force) plus.runtime.quit()
      return
    }
    plus.runtime.openURL(apkUrl) // iOS 跳 App Store
    return
  }
  if (!wgtUrl) return
  uni.showLoading({ title: '下载更新 0%', mask: true })
  downloadAndInstall(wgtUrl, (p) => {
    uni.showLoading({ title: '下载更新 ' + p + '%', mask: true })
  })
    .then(() => {
      uni.hideLoading()
      uni.showModal({
        title: '更新完成',
        content: 'v' + versionName + ' 已就绪，重启应用生效。',
        showCancel: false,
        confirmText: '重启',
        success: () => plus.runtime.restart(),
      })
      // 强制更新且用户不点：5 秒后自动重启
      if (forced || force) setTimeout(() => plus.runtime.restart(), 5000)
    })
    .catch((e) => {
      uni.hideLoading()
      uni.showToast({ title: e.message || '更新失败', icon: 'none' })
      // 强制更新失败也放行本次（下次启动再试），避免用户被卡死
    })
}
