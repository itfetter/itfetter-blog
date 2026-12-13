# 首页风景管理

2026-12-13 · Codex · 取消首页手动切换及访客缓存读取。后台站点设置预览与首页共用 lighthouse.js。通过现有登录保护的 POST /admin/content 保存 settings.season（auto、spring、summer、autumn、winter）及 period（auto、day、night）。默认跟随访客本地月份和时间，指定后所有访客重新加载首页生效。静态站点需同步 lighthouse.js。

Chrome 1280×920 浅色和 375×820 深色检查后台预览和首页，调整预览高度。隔离测试覆盖选择保存、公开读取、未登录拒绝、非法值和旧偏好。未用真机。
[PR #43](https://github.com/itfetter/itfetter-blog/pull/43) 的 [验证](https://github.com/itfetter/itfetter-blog/actions/runs/49079494120)、[主分支](https://github.com/itfetter/itfetter-blog/actions/runs/49079556690)、[镜像](https://github.com/itfetter/itfetter-blog/actions/runs/49079556675) 通过。
生产容器健康，未登录桌面和手机宽度复查首页冬景，无切换按钮。未修改生产站点设置。
