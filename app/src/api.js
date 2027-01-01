// API 封装：token 存 storage；资源相对路径（dev 走 vite 代理 / H5 走 nginx 同源）
const BASE = '' // H5 同源部署；小程序/App 打包时改成 https://你的域名

let tokenCache = ''

export function setToken(t) {
  tokenCache = t || ''
  uni.setStorageSync('sa_token', tokenCache)
}
export function getToken() {
  if (!tokenCache) tokenCache = uni.getStorageSync('sa_token') || ''
  return tokenCache
}
export function clearToken() {
  tokenCache = ''
  uni.removeStorageSync('sa_token')
}

export function request(path, { method = 'GET', body, base } = {}) {
  const prefix = base !== undefined ? base : BASE
  return new Promise((resolve, reject) => {
    uni.request({
      url: prefix + path,
      method,
      data: body,
      timeout: 15000,
      header: {
        'content-type': 'application/json',
        ...(getToken() ? { authorization: 'Bearer ' + getToken() } : {}),
      },
      success: (res) => {
        if (res.statusCode === 401) {
          clearToken()
          uni.reLaunch({ url: '/pages/login/login' })
          reject(new Error('请先登录'))
          return
        }
        if (res.statusCode >= 400) {
          reject(new Error((res.data && res.data.error) || ('请求失败 ' + res.statusCode)))
          return
        }
        resolve(res.data)
      },
      fail: (e) => reject(new Error(e.errMsg || '网络异常')),
    })
  })
}

// 案件静态资源（payload 里的 assets/... 相对路径）
export function assetUrl(p) {
  if (!p) return ''
  return BASE + '/' + String(p).replace(/^\//, '')
}
