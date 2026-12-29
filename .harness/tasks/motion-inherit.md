# 子页动效跟随首页

Codex 已上线。子页 banners.motion 增加 inherit，保留旧配置和首页三档。双端验证预览、统一保存、刷新及前台实际动效。

隔离 Chrome 1280×900、375×900 模拟，逐张检查文章、关于控件和预览四图，无横向溢出。四子页跟随三档首页，减少动态效果下预览、统一保存、刷新及前台动画通过，未用真机。

[PR #135](https://github.com/itfetter/itfetter-blog/pull/135) 上线 c1a131d48af0ecee7d7da36b18ca4f74db614cd7。[PR 验证](https://github.com/itfetter/itfetter-blog/actions/runs/52468781569)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52468890759)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52468890845)通过。服务健康、首页后台入口可达，四文件摘要一致，未写生产设置。待用户验收。
