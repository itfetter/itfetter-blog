# 阅读、评论与设置

2026-12-12 · Codex · [PR #16](https://github.com/itfetter/itfetter-blog/pull/16)

- 文章标题、导语、预计阅读时长和互动信息集中展示，可直接进入讨论。文末突出下一篇入口。
- 评论加载提示独立于发送提示，输入与回复显示字符数，保留切换草稿。设置页分组，站名、作者和介绍实时预览，密码修改和导出独立。
- [PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/48993745535)和[主分支检查](https://github.com/itfetter/itfetter-blog/actions/runs/48993904581)通过。Chrome 375px 覆盖讨论链接、独立状态节点、70 字符标题预览与放弃修改。另用 Chrome 模拟 503、重试、2000 字符上限、切换并取消回复，计数与草稿恢复正确。未操作生产评论、密码和设置，未验证真机软键盘。
- [镜像](https://github.com/itfetter/itfetter-blog/actions/runs/48993904686)摘要一致，生产容器健康。公网首页与样式包含更新，匿名管理数据返回 401。本地代码与测试哈希匹配。后续根据真实使用反馈调整。
