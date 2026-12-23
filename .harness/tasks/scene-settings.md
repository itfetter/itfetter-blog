# 页面横幅管理

2026-12-23 · `3a0fb4b` 已上线

- 站点设置 → 页面横幅。settings.banners 按 home、archive、notes、projects、about 保存标题、简介和图片。文字留空沿用默认值。首页沿用 settings.motion、season、period，其他四页动效独立且默认关闭。自定义图仅叠加季节效果，恢复默认首页图可重新显示灯塔、海浪和烟雾。
- 切换页面保留编辑，保存设置后统一生效。后台通过 /admin/media 预览上传，保存时更新 public_media，前台使用预览尺寸。HTTP 测试验证保存前、保存后及恢复默认后的访问权限。
- 隔离 Chrome 1280、375、320 像素验证五页切换、标题与简介、动效设置、首页及文章横幅上传和恢复、统一保存和前台回读。[验证](https://github.com/itfetter/itfetter-blog/actions/runs/51231669514)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51231669505)通过。
- 生产容器健康，镜像 `sha256:08c8c3d2d7255b22b720c70aeba6d2149b0d4f0a1dae9546a37039f0c797f94e`。公网同三种宽度检查五页新版脚本、默认图及布局。手机为模拟视口，未登录生产后台或改动线上设置。

2026-12-13 · Codex · 取消首页手动切换及访客缓存读取。后台站点设置预览与首页共用 lighthouse.js。通过现有登录保护的 POST /admin/content 保存 settings.season（auto、spring、summer、autumn、winter）及 period（auto、day、night）。默认跟随访客本地月份和时间，指定后所有访客重新加载首页生效。静态站点需同步 lighthouse.js。

Chrome 1280×920 浅色和 375×820 深色检查后台预览和首页，调整预览高度。隔离测试覆盖选择保存、公开读取、未登录拒绝、非法值和旧偏好。未用真机。
[PR #43](https://github.com/itfetter/itfetter-blog/pull/43) 的 [验证](https://github.com/itfetter/itfetter-blog/actions/runs/49079494120)、[主分支](https://github.com/itfetter/itfetter-blog/actions/runs/49079556690)、[镜像](https://github.com/itfetter/itfetter-blog/actions/runs/49079556675) 通过。
生产容器健康，未登录桌面和手机宽度复查首页冬景，无切换按钮。未修改生产站点设置。
