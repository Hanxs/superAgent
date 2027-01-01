<script>
import { checkUpdate } from './game/updater.js'

export default {
  onLaunch() {
    console.log('超级探员 onLaunch')
    // App 端启动时检查热更新（wgt 静默升级；H5/小程序自动跳过）
    checkUpdate()
  },
}
</script>

<style>
/* 全局风格：沿用 demo 的做旧纸感 + 墨蓝主色 */
page, .page-root {
  --ink: #16283c;
  --paper: #f3eee1;
  --paper-2: #fbf9f1;
  --seal: #b23a2e;
  --muted: #6b7688;
  --gold: #c9a25a;
  background: var(--paper);
  color: var(--ink);
  font-size: 15px;
}
page {
  font-family: -apple-system, 'PingFang SC', 'Songti SC', serif;
}
.card {
  background: var(--paper-2);
  border: 2px solid var(--ink);
  border-radius: 10px;
  box-shadow: 4px 4px 0 rgba(22, 40, 60, 0.14);
  overflow: hidden;
}
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 18px;
  border-radius: 8px;
  border: 2px solid var(--ink);
  background: var(--paper-2);
  font-size: 15px;
  color: var(--ink);
  line-height: 1.4;
}
.btn.primary {
  background: var(--seal);
  color: #fff8ea;
  border-color: #8f2a21;
}
.btn.ghost { background: transparent; }
.btn.disabled { opacity: 0.45; }
.sec-hd {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 18px 2px 8px;
}
.sec-title { font-weight: 700; font-size: 16px; }
.tag {
  display: inline-block;
  font-size: 11px;
  padding: 1px 8px;
  border: 1px solid var(--ink);
  border-radius: 999px;
  margin-right: 6px;
}
</style>
