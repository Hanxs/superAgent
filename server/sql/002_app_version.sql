-- APP 热更新版本表（wgt 资源包；原生整包改动走 apk/ipa 商店更新）

CREATE TABLE IF NOT EXISTS app_versions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  platform VARCHAR(16) NOT NULL DEFAULT 'android' COMMENT 'android/ios',
  version_name VARCHAR(16) NOT NULL COMMENT '展示版本 0.2.0',
  version_code INT NOT NULL COMMENT '递增数字版本（比对依据）',
  wgt_url VARCHAR(255) NOT NULL DEFAULT '' COMMENT 'wgt 包下载地址（相对 /wgt/ 或完整 URL）',
  apk_url VARCHAR(255) NOT NULL DEFAULT '' COMMENT '整包地址（原生模块变更时引导去下载/商店）',
  is_force TINYINT NOT NULL DEFAULT 0 COMMENT '1 强制更新（弹窗不可关）',
  min_code INT NOT NULL DEFAULT 0 COMMENT '低于此版本的客户端强制更新',
  notes VARCHAR(500) NOT NULL DEFAULT '' COMMENT '更新说明',
  status VARCHAR(16) NOT NULL DEFAULT 'online' COMMENT 'online/offline（回滚用）',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_plat_code (platform, version_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='APP 版本发布记录';
