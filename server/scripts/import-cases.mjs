// 把 data/cases/*.json（由原型 demo 提取）导入 MySQL cases 表
// 用法：npm run import:cases [-- --dir ../data/cases]
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import mysql from 'mysql2/promise'
import 'dotenv/config'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dir = path.resolve(__dirname, '../data/cases')

const cfg = {
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER || 'super_agent',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'super_agent',
  charset: 'utf8mb4',
  allowPublicKeyRetrieval: true,
}
const conn = await mysql.createConnection(cfg)

const series = JSON.parse(readFileSync(path.join(dir, '_series.json'), 'utf8'))
const seriesOf = {}
series.forEach(s => s.stories.forEach(k => { seriesOf[k] = s.id }))

const files = readdirSync(dir).filter(f => f.endsWith('.json') && f !== '_series.json')
let n = 0
for (const f of files) {
  const key = f.replace(/\.json$/, '')
  const j = JSON.parse(readFileSync(path.join(dir, f), 'utf8'))
  const st = j.story || {}
  const seriesKey = seriesOf[key] || 'rain'
  const sortNo = series.flatMap((s, si) => s.stories.map((k, i) => k === key ? si * 100 + i : null)).find(v => v !== null) ?? 999

  await conn.execute(
    `INSERT INTO cases (case_key, series, no, title, diff, diff_name, minutes, char_tag, cover, summary, hook, focus, tip, cast_json, payload, is_week, status, sort_no)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE
       series=VALUES(series), no=VALUES(no), title=VALUES(title), diff=VALUES(diff), diff_name=VALUES(diff_name),
       minutes=VALUES(minutes), char_tag=VALUES(char_tag), cover=VALUES(cover), summary=VALUES(summary),
       hook=VALUES(hook), focus=VALUES(focus), tip=VALUES(tip), cast_json=VALUES(cast_json),
       payload=VALUES(payload), is_week=VALUES(is_week), status=VALUES(status), sort_no=VALUES(sort_no)`,
    [
      key, seriesKey, st.no || '', st.title || key, st.diff || 'L1', st.diffName || '', Number(st.minutes) || 15,
      st.char || '', st.cover || '', st.desc || '', st.hook || '', st.focus || '', j.tip || '',
      JSON.stringify(st.cast || []), JSON.stringify(j), st.week ? 1 : 0, st.status === 'open' || st.status ? 'open' : 'soon', sortNo,
    ],
  )
  n++
  console.log('imported', key, st.title || '')
}
console.log(`done: ${n} cases`)
await conn.end()
