#!/usr/bin/env bash
# 在已运行的 MySQL 容器（默认 app-mysql，与 danci-cat 同机复用）里初始化 super_agent。
# 用法： bash mysql-setup-docker.sh ../server/sql/001_schema.sql [容器名]
set -euo pipefail

SCHEMA_FILE="${1:-../server/sql/001_schema.sql}"
CTR="${2:-app-mysql}"
DB_NAME="super_agent"
DB_USER="super_agent"
# 宿主机上的应用经 docker-proxy 进来，MySQL 看到的源地址是 docker0 网关；
# 写成具体地址而不是 '%'，公网即使摸到 3306 也没有可用账号
DB_HOST="${DB_HOST:-172.17.0.1}"
ENV_FILE="/etc/super-agent/db.env"

docker ps --format '{{.Names}}' | grep -qx "$CTR" || { echo "容器 $CTR 不在运行"; exit 1; }
[[ -f "$SCHEMA_FILE" ]] || { echo "找不到建表脚本：$SCHEMA_FILE（相对 deploy/ 目录执行）"; exit 1; }

echo "==> 1/5 数据持久化检查"
MOUNTS=$(docker inspect -f '{{json .Mounts}}' "$CTR")
echo "   挂载：$MOUNTS"
if ! grep -q '/var/lib/mysql' <<<"$MOUNTS"; then
  echo "   !! 容器里的 /var/lib/mysql 没有落到卷或宿主目录：删容器 = 丢数据。"
  echo "   !! 先在 compose 里给它补 volumes，再回来跑本脚本。"
  exit 1
fi

if docker exec -i "$CTR" sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot -e "SELECT 1" >/dev/null 2>&1'; then
  ROOT_LOGIN='MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot'
elif docker exec -i "$CTR" sh -c 'mysql -uroot -e "SELECT 1" >/dev/null 2>&1'; then
  ROOT_LOGIN='mysql -uroot'
else
  echo "   进不去容器里的 MySQL。手工确认一下： docker exec -it $CTR mysql -uroot -p"
  exit 1
fi

admin() { docker exec -i "$CTR" sh -c "$ROOT_LOGIN --default-character-set=utf8mb4 \"\$@\"" sh "$@"; }

echo "==> 2/5 生成应用账号口令（只落盘一次，重跑沿用）"
if [[ -f "$ENV_FILE" ]]; then
  echo "   已有 $ENV_FILE，沿用其中口令"
else
  mkdir -p "$(dirname "$ENV_FILE")"
  PW=$(head -c 32 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24)
  cat > "$ENV_FILE" <<EOF
MYSQL_HOST=host.docker.internal
MYSQL_PORT=3306
MYSQL_DATABASE=$DB_NAME
MYSQL_USER=$DB_USER
MYSQL_PASSWORD=$PW
# 开发态固定验证码；接 SMS 后改 off
DEV_AUTH_CODE=246810
EOF
  chmod 600 "$ENV_FILE"
  echo "   写入 $ENV_FILE（权限 600）"
fi

echo "==> 3/5 建库建账号"
admin -e "CREATE DATABASE IF NOT EXISTS \`$DB_NAME\` DEFAULT CHARSET utf8mb4"
PW=$(grep '^MYSQL_PASSWORD=' "$ENV_FILE" | cut -d= -f2-)
admin -e "CREATE USER IF NOT EXISTS '$DB_USER'@'$DB_HOST' IDENTIFIED BY '$PW'"
admin -e "ALTER USER '$DB_USER'@'$DB_HOST' IDENTIFIED BY '$PW'"
admin -e "GRANT ALL ON \`$DB_NAME\`.* TO '$DB_USER'@'$DB_HOST'"
admin -e "FLUSH PRIVILEGES"

echo "==> 4/5 建表"
admin "$DB_NAME" < "$SCHEMA_FILE"

echo "==> 5/5 验证"
admin -e "SHOW TABLES FROM \`$DB_NAME\`"
echo "完成。API 容器启动后请导入案件数据：npm run import:cases（或在容器里执行）。"
