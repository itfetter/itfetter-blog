# 文章、笔记、项目横幅四季昼夜

Codex 已上线。三页分别八景，沿用 season、period、motion 和自定义图片。验证前台和预览双端、保存、CI、部署及资源。

隔离 Chrome 桌面 1280×900 和手机模拟 375×900，三页 24 景前台和后台设置逐一切换、图片解码通过，统一保存成功。逐张目视文章冬日、笔记春夜、项目秋日双端前后台共 12 图，文字清晰，插画主体可见，未见遮挡、横向溢出。未用真机。

[PR #137](https://github.com/itfetter/itfetter-blog/pull/137) 已上线 9fd769329647e2e1e8c3b1813695896832be6c54。[PR 验证](https://github.com/itfetter/itfetter-blog/actions/runs/52474728563)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52474882311)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52474882319)通过。容器健康，首页后台入口可达，线上 CSS 与脚本包含新规则，24 图均 200 且大小匹配。未改生产设置，待用户验收。
