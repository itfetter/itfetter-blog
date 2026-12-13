# DeepSeek 密钥加密保存

2026-12-13 · Codex

站点设置沿用 POST /admin/cover，增加 persistent 和 encrypted 来源。配置 BLOG_COVER_MASTER_FILE 时使用独立挂载的 32 字节主密钥，SQLite 只写 AES-256-GCM 密文与随机 nonce。无主密钥配置的本地预览仍限会话。CI 和镜像使用 cryptography 51.0.1。主密钥须与数据分开安全备份，勿覆盖或提交。

待 CI 与部署。
