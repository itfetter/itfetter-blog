# 首页风景管理

2026-12-13 · Codex · 取消首页手动切换及访客缓存读取。后台站点设置预览与首页共用 lighthouse.js。通过现有登录保护的 POST /admin/content 保存 settings.season（auto、spring、summer、autumn、winter）及 period（auto、day、night）。默认跟随访客本地月份和时间，指定后所有访客重新加载首页生效。静态站点需同步 lighthouse.js。

本地桌面与手机联调通过，待 CI 与上线。
