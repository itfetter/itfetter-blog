# 首页无图文章排版

2026-12-13 · Codex · 缺少封面或图片加载失败时，文字跨越两列。保留示例文章与原配图去重规则。Chrome 1280×920 浅色、375×820 深色分别查看无封面和图片失败状态，标题不再挤入缩略图列，未见横向溢出。

[PR #37](https://github.com/itfetter/itfetter-blog/pull/37) 的 [检查](https://github.com/itfetter/itfetter-blog/actions/runs/49073464469)、[主分支](https://github.com/itfetter/itfetter-blog/actions/runs/49073497076) 和 [镜像发布](https://github.com/itfetter/itfetter-blog/actions/runs/49073497105) 通过。云端 Chrome 断言 1280 和 375 像素宽度下无图正文铺满列表行。未使用真机。线上 ffad0ff 健康，核对样式与本地备份哈希。已完成。
