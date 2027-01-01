import 'dotenv/config'

function num(v, d) { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : d }
function list(v) { return (v || '').split(',').map(s => s.trim()).filter(Boolean) }

export const config = {
  port: num(process.env.PORT, 3001),
  host: process.env.HOST || '127.0.0.1',
  corsOrigin: list(process.env.CORS_ORIGIN),

  mysql: {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: num(process.env.MYSQL_PORT, 3306),
    user: process.env.MYSQL_USER || 'super_agent',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'super_agent',
  },

  // 登录态
  tokenTtlDays: num(process.env.TOKEN_TTL_DAYS, 30),
  codeTtlMinutes: num(process.env.CODE_TTL_MINUTES, 5),

  // 开发态固定验证码（生产未配置 SMS 时也用它兜底，db.env 里可关）
  devAuthCode: process.env.DEV_AUTH_CODE || '246810',
  devAuthCodeEnabled: process.env.DEV_AUTH_CODE !== 'off',

  // 静态资源目录（场景图/人物像/配音）
  assetsDir: process.env.ASSETS_DIR || new URL('../data/assets/', import.meta.url).pathname,

  // APP 热更新
  wgtDir: process.env.WGT_DIR || new URL('../data/wgt/', import.meta.url).pathname,
  adminKey: process.env.ADMIN_KEY || 'super-admin-dev',
}
