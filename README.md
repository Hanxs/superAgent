# superAgent（超级探员）

侦探推理游戏 APP。玩家扮演探员，勘查现场、收集线索、建立矛盾、庭审指控。
原型见《超级探员_Demo_v3.9_旧城与北境案件扩充.html》；框架与部署参照 danci-cat（english_notebook）。

## 结构

```
server/   Fastify + mysql2 后端（ESM，Node>=18）
  sql/          编号迁移（001 起步）
  scripts/      import-cases.mjs 案件数据入库
  data/assets   场景图/人物像/配音等静态资源（/assets/* 直接服务）
app/      uni-app（Vue3）前端：一套代码出 H5 / App / 微信小程序
deploy/   compose.api.yml(API 容器) + compose.web.yml(nginx) + mysql-setup-docker.sh(super_agent)
```

## 数据库

库名 `super_agent`（部署时由 deploy/mysql-setup-docker.sh 创建，开发环境手动建）。
核心表：users / auth_codes / auth_tokens / cases / runs / trial_results / ratings / solves / app_versions。

## 本地开发

```bash
# 1. MySQL
mysql.server start
mysql -uroot -e "CREATE DATABASE IF NOT EXISTS super_agent DEFAULT CHARSET utf8mb4"
mysql -uroot super_agent < server/sql/001_schema.sql

# 2. 案件数据入库（首次）
cd server && npm install
cp .env.example .env   # 按需改
npm run import:cases

# 3. 启动 API（默认 127.0.0.1:3001）
npm run dev

# 4. 前端
cd ../app && npm install && npm run dev:h5
```

登录：任意手机号 + 验证码。开发态验证码固定 `246810`（config DEV_AUTH_CODE）。

## 线上部署（ECS，参照 danci-cat）

```bash
# 源码 /root/superAgent；复用机器上已有的 app-mysql 容器
cd deploy && bash mysql-setup-docker.sh ../server/sql/001_schema.sql
docker compose -f compose.api.yml up -d --build super-api
# nginx 静态/H5/证书
docker compose -f compose.web.yml up -d
```

API 只发布在 127.0.0.1:3001，公网仅 nginx 8443（HTTPS）。

## APP 热更新（wgt）

适用纯 JS/资源变更；原生插件或编译器大版本变更需整包（apkUrl 引导下载/商店）。

```bash
# 1. 改 manifest.json 的 versionName/versionCode（递增）
# 2. 打 wgt 包（构建 App 资源并压缩；产物直接落到 server/data/wgt/）
cd app && npm run build:wgt
# 3. 发布（x-admin-key 与 server 的 ADMIN_KEY 一致；force=1 强制更新，minCode 设强制门槛）
curl -X POST https://<api>/api/app/version -H "x-admin-key: $ADMIN_KEY" \
  -H 'content-type: application/json' \
  -d '{"versionName":"0.2.0","versionCode":2,"wgtUrl":"/wgt/super-agent_0.2.0_2.wgt","notes":"修复庭审评分"}'
# 回滚：同参数再 POST 一次，status:"offline" 即下线该版本
```

App 端启动时（App.vue → game/updater.js）自动检查，旧客户端弹窗 → 下载 wgt → plus.runtime.install → 重启。
App 端打包前记得把 updater.js 顶部的 APP_API_BASE 改成线上 API 地址。
