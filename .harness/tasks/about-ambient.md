# 关于横幅季节氛围动效

Codex 已上线。更名并修复层级，预览独立于减少动态效果，前台尊重系统。沿用 banners.about.motion，双端开关、图片和保存验证。

Chrome 隔离 1280×880、375×880 手机模拟。复现减少动态效果时预览 display:none，背景与动效均为层 0。改为层 1，文字保持层 2。预览开关与保存、前台减少动态效果和四季动画运行检查通过。目视默认图、自定义图、预览与开关，手机开关原先太远，前移后双端重看可同屏。未用真机。

[PR #126](https://github.com/itfetter/itfetter-blog/pull/126) 合入并上线 dd6f283。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/52425866121)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52426019198)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52426019136)通过。生产健康，首页、后台入口可达，三文件摘要一致。未登录生产后台或更改开关，用户验收待定。
