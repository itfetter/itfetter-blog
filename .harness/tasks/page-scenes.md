# 五页场景选择

Codex 已上线。首页沿用原设置，其他页 banners 独立 season/period，缺省 inherit，动效保留三档。验收双端预览、独立、跟随、自动和统一保存。

Node 语法通过。隔离 Chrome 1280×900 和 375×900 模拟，逐张检查五页预览和控件共十二图，无横向溢出或遮挡。验证默认跟随、自动、文章春日、笔记夏季跟随昼夜、项目白天跟随季节、关于秋夜，改首页后统一保存、刷新和公开四页状态核对通过。未用真机。

[PR #134](https://github.com/itfetter/itfetter-blog/pull/134) 上线 ddf5c70fbf0178c58fa66aa7e8196eb4f712cb6e。[PR](https://github.com/itfetter/itfetter-blog/actions/runs/52467097973)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52467200195)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52467200203)通过。服务健康、首页后台入口可达，admin.js、lighthouse.js、content_store.py 和 styles.css 摘要一致，未写生产设置。待用户验收。
