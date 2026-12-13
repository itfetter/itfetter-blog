# 一体式日期时间选择

2026-12-13 · Codex · [PR #25](https://github.com/itfetter/itfetter-blog/pull/25)

- 日期、小时和分钟共用一个入口。日历右侧两列分别滚动，选日期后保持展开，完成或 Esc 收起。沿用北京时间和至少提前一小时的限制。
- 本机 Chrome 临时数据，1280×920 浅色文章和笔记、375×820 深色文章和笔记。跨月选择 12:30；初版手机日期列偏挤，加宽后复查并排显示，无页面横向溢出。未实测真机滚轮或生产写入。
- [PR](https://github.com/itfetter/itfetter-blog/actions/runs/49001078872) 和 [主分支](https://github.com/itfetter/itfetter-blog/actions/runs/49001143885) 验证通过，增加日期后保持展开、00:05、完成、重开与 Escape 回归。[镜像发布](https://github.com/itfetter/itfetter-blog/actions/runs/49001143837) 通过，容器健康，本地代码及测试与提交哈希一致。后续按真机使用反馈调整。
