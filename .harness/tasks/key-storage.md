# DeepSeek 密钥加密保存

2026-12-13 · Codex

站点设置沿用 POST /admin/cover，增加 persistent 和 encrypted 来源。配置 BLOG_COVER_MASTER_FILE 时使用独立挂载的 32 字节主密钥，SQLite 只写 AES-256-GCM 密文与随机 nonce。无主密钥配置的本地预览仍限会话。CI 和镜像使用 cryptography 51.0.1。主密钥须与数据分开安全备份，勿覆盖或提交。

- [PR #33](https://github.com/itfetter/itfetter-blog/pull/33) 修正 CI YAML 后，[验证](https://github.com/itfetter/itfetter-blog/actions/runs/49066181291)、[主分支](https://github.com/itfetter/itfetter-blog/actions/runs/49066238218)、[镜像](https://github.com/itfetter/itfetter-blog/actions/runs/49066238107) 通过。隔离数据验证重新登录、新进程解密、错误主密钥拒绝与恢复、更新删除、导出隔离以及 Chrome 加密状态。
- Chrome 1280×920 浅色和 375×820 深色用模拟状态查看未配置、已保存和操作按钮，未见遮挡。未用真机。
- 首次拉取超时后重试成功，37c9b1f 健康，主密钥挂载只读，容器加密库版本核对通过，未登录 POST /admin/cover 返回 401。未写生产密钥或请求付费服务。代码与测试已核对哈希。
- 首次部署在 secrets/cover-master 放置 32 字节随机文件，容器用户 10001 可读，权限 0400。已有部署须保留同一文件。旧会话数据不迁移，作者下次填写后点击保存密钥即可。
