# 四季灯塔

2026-12-13 · Codex · 首页使用四张昼夜组合图。按设备本地月份及 06:00、18:00 切换，3/6/9/12 月开始春夏秋冬。季节与昼夜可独立手选，itfetter-lighthouse 保存本浏览器偏好，恢复自动不改变站点配色。图片失败回退原海岸图。

Chrome 1280×920 和 375×820 检查四季昼夜八个场景，调整菜单方向减少遮挡。修复 Esc 返回焦点后，[PR #41](https://github.com/itfetter/itfetter-blog/pull/41) 的 [检查](https://github.com/itfetter/itfetter-blog/actions/runs/49077726891)、[主分支](https://github.com/itfetter/itfetter-blog/actions/runs/49077796596)、[镜像发布](https://github.com/itfetter/itfetter-blog/actions/runs/49077796608) 通过。覆盖月份与时段边界、图片解码、刷新恢复、Esc 和恢复自动。未用真机或等待真实换季。
生产 dadb66a 容器健康，四张图片请求成功，公开首页电脑和手机自动显示冬季白天，手动选择秋季夜晚及恢复自动正常。已核对本地备份。已完成。
