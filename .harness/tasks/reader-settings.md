# 阅读、评论与设置

2026-12-23 · 后台登录 · `012f134` 已上线

- 旧版会话仅存内存，升级后需重新登录一次。新版 Cookie 与 SQLite 的 admin_sessions 同步设置固定期限，默认 7 天，勾选后 30 天。只存令牌的 SHA-256 摘要和过期时间。每次受保护请求检查期限，登录和退出时清理过期记录。保留 /data/blog.sqlite3 即可跨部署延续有效会话。
- 隔离 Chrome 桌面 1280、手机模拟 320 和 375 像素验证登录、Cookie 期限和退出。HTTP 回归覆盖改密注销两个会话、重启后继续访问和模拟到期返回 401。
- [CI](https://github.com/itfetter/itfetter-blog/actions/runs/51220551935) 和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51220551797)通过。生产摘要 `sha256:f2c38a030e6afb032d7304be62af8905b9886478ebc747fa3a0fe56f40c0c7ac`，容器健康，会话表结构已核对。公网同三种宽度复查登录页，手机模拟触控勾选成功。未登录访问 /admin/content 返回 401。未使用生产账号登录或改密。

2026-12-22 · 阅读时长 · `bbad2ca` 已上线

- 首页与详情共用 readingMinutes。中文每分钟 300 字，英文每分钟 200 词，正文图片每张 10 秒，围栏代码块每个非空行 3 秒。合计向上取整到分钟，至少 1 分钟。这些参数用于估算，未采集读者停留时间。
- [验证](https://github.com/itfetter/itfetter-blog/actions/runs/50987920074)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/50987920106)通过。生产容器健康，镜像摘要为 `sha256:17b6873a2a15e1417565a600f3b5995465ab607a9d03c161aa655430662116ee`。
- 本地与公网 Chrome 桌面 1280 和手机模拟 320、375 像素宽，从首页打开《给本地预览做一份发布前清单》，列表与详情均显示「约 1 分钟」。窄屏保留时长，允许换行。

2026-12-12 · Codex · [PR #16](https://github.com/itfetter/itfetter-blog/pull/16)

- 文章标题、导语、预计阅读时长和互动信息集中展示，可直接进入讨论。文末突出下一篇入口。
- 评论加载提示独立于发送提示，输入与回复显示字符数，保留切换草稿。设置页分组，站名、作者和介绍实时预览，密码修改和导出独立。
- [PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/48993745535)和[主分支检查](https://github.com/itfetter/itfetter-blog/actions/runs/48993904581)通过。Chrome 375px 覆盖讨论链接、独立状态节点、70 字符标题预览与放弃修改。另用 Chrome 模拟 503、重试、2000 字符上限、切换并取消回复，计数与草稿恢复正确。未操作生产评论、密码和设置，未验证真机软键盘。
- [镜像](https://github.com/itfetter/itfetter-blog/actions/runs/48993904686)摘要一致，生产容器健康。公网首页与样式包含更新，匿名管理数据返回 401。本地代码与测试哈希匹配。后续根据真实使用反馈调整。
