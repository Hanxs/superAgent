#!/bin/bash
# 云打包「超级探员」正式 Android 包（自有证书）
#
# 参照 danci-cat 的 pack-android.sh：HBuilderX cli 提交云打包，成功后日志里给临时下载链接。
#
# ⚠️ 必须在「终端.app」里跑（或非受限 shell）：HBuilderX cli 启动时要执行 /bin/ps，
#    沙箱环境会报 "Operation not permitted"。
#
# 用法：
#   bash app/scripts/pack-android.sh
#
set -euo pipefail

HXB="/Applications/HBuilderX.app/Contents/MacOS/cli"
PROJ="/Users/hanxs/git/superAgent/app"
CERT="/Users/hanxs/git/superAgent/output/keys/superagent-release.jks"
CERT_ALIAS="superagent"
CERT_PASS="superagent2027"
PKG="xuxin.superagent.detective"

[ -x "$HXB" ] || { echo "找不到 HBuilderX：$HXB"; exit 1; }
[ -f "$CERT" ] || { echo "找不到签名证书：$CERT"; exit 1; }

VER_NAME=$(python3 -c "import json;print(json.load(open('$PROJ/src/manifest.json'))['versionName'])")
VER_CODE=$(python3 -c "import json;print(json.load(open('$PROJ/src/manifest.json'))['versionCode'])")

# 预检：permissions / excludePermissions 的元素必须是完整 XML 标签（danci-cat 踩过的坑）
python3 - "$PROJ/src/manifest.json" <<'PY'
import json, sys
m = json.load(open(sys.argv[1], encoding='utf-8'))
a = (m.get('app-plus') or {}).get('distribute', {}).get('android') or {}
bad = []
for key in ('permissions', 'excludePermissions'):
    for it in (a.get(key) or []):
        s = str(it).strip()
        if not (s.startswith('<uses-') and s.endswith('/>')):
            bad.append(f'{key}: {s!r}')
if bad:
    print('manifest.json 权限格式不对，云打包会报「格式不正确」。必须是完整 XML 标签：')
    for b in bad:
        print('  ' + b)
    sys.exit(1)
PY

echo "──────────────────────────────────────────"
echo " 项目    : $PROJ"
echo " 包名    : $PKG"
echo " 版本    : $VER_NAME (versionCode $VER_CODE)"
echo " 证书    : $CERT_ALIAS @ $(basename "$CERT")"
echo "──────────────────────────────────────────"
echo
echo "① 确认 HBuilderX 已登录 DCloud 账号（danci-cat 打过包，登录态应该在）"
echo "② 拉起 HBuilderX 并提交云打包，排队 5~25 分钟"
echo

"$HXB" open >/dev/null 2>&1 || true
sleep 12

LOGDIR="/Users/hanxs/git/superAgent/output/pack-logs"
mkdir -p "$LOGDIR"
LOG="$LOGDIR/pack-$VER_NAME-$(date +%Y%m%d-%H%M%S).log"

set +e
"$HXB" pack \
  --project "$PROJ" \
  --platform android \
  --android.packagename "$PKG" \
  --android.androidpacktype 0 \
  --android.certalias "$CERT_ALIAS" \
  --android.certfile "$CERT" \
  --android.certpassword "$CERT_PASS" \
  --android.storepassword "$CERT_PASS" 2>&1 | tee "$LOG"
set -e

echo
echo "──────────────── 结果判定 ────────────────"
if grep -q "格式不正确" "$LOG"; then
  echo "❌ 云打包返回「格式不正确」——manifest 里有字段格式不对"
elif grep -qE "打包成功|success" "$LOG"; then
  echo "✅ 打包成功"
else
  echo "⚠️ 日志里没有「打包成功」字样，完整日志：$LOG"
fi

echo
echo "日志里的临时下载链接（只能下 5 次）："
grep -Eo 'https?://[^ "]+' "$LOG" \
  | grep -viE 'uniapp\.dcloud\.net\.cn|dev\.dcloud\.net\.cn/pages/common|dev\.dcloud\.net\.cn/pages/app/app' \
  | tail -5 || true
echo
echo "落地命令："
echo "  curl -L -o \"output/超级探员-v${VER_NAME}-正式.apk\" \"<上面那个地址>\""
echo
echo "下完后核对："
echo "  ~/Library/Android/sdk/build-tools/35.0.0/aapt2 dump badging \"output/超级探员-v${VER_NAME}-正式.apk\" | head -3"
