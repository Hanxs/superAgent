// 打 wgt 热更新包：uni build -p app → 把 dist/build/app 压成 wgt
// 用法：npm run build:wgt [-- --notes "更新说明"]
// 产物：server/data/wgt/super-agent_<versionName>_<versionCode>.wgt（API 的 /wgt/ 前缀直接下发）
import { execSync } from 'node:child_process'
import { createWriteStream } from 'node:fs'
import { readdir, readFile, rm, mkdir } from 'node:fs/promises'
import path from 'node:path'
import url from 'node:url'

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist', 'build', 'app')
const OUT_DIR = path.resolve(ROOT, '..', 'server', 'data', 'wgt')

const manifest = JSON.parse(await readFile(path.join(ROOT, 'src', 'manifest.json'), 'utf8'))
const versionName = manifest.versionName
const versionCode = manifest.versionCode
const notes = process.argv.includes('--notes')
  ? process.argv[process.argv.indexOf('--notes') + 1]
  : ''

console.log(`构建 App 资源（v${versionName} / ${versionCode}）...`)
execSync('npx uni build -p app', { cwd: ROOT, stdio: 'inherit' })

// wgt = zip 包（根目录含 manifest.json / app-service.js 等）
const { execFileSync } = await import('node:child_process')
await mkdir(OUT_DIR, { recursive: true })
const out = path.join(OUT_DIR, `super-agent_${versionName}_${versionCode}.wgt`)
try { await rm(out) } catch {}
// macOS 自带 zip；压缩 dist 内容为 wgt 根
execFileSync('zip', ['-rq', out, '.'], { cwd: DIST })

console.log(`✅ wgt 已生成：${out}`)
console.log(`发布：curl -X POST <api>/api/app/version -H "x-admin-key: <ADMIN_KEY>" \\
  -H 'content-type: application/json' \\
  -d '{"versionName":"${versionName}","versionCode":${versionCode},"wgtUrl":"/wgt/super-agent_${versionName}_${versionCode}.wgt","notes":"${notes}"}'`)
