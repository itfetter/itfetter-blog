# 首页文章配图

2026-12-13 · Codex · [PR #27](https://github.com/itfetter/itfetter-blog/pull/27)

- 取消首页文章缩略图的海岸背景。新增电脑、手机与纸质发布清单图片及静态路径。优先作者封面，缺失时根据标题、摘要关键词匹配本地配图，跳过已占用的图片。无匹配或图片加载失败时文字占整行，保留手机摘要。未改文章数据。
- Chrome 隔离样稿 1280×920 浅色与 375×820 深色，逐张检查正常与图片失败布局，未见空框或页面溢出。未实测真机。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/49051869760) 和 [主分支](https://github.com/itfetter/itfetter-blog/actions/runs/49051908183) 通过，覆盖指定封面、重复图片、无匹配及图片加载。
- [镜像发布](https://github.com/itfetter/itfetter-blog/actions/runs/49051908260) 通过。生产容器健康，清单配图可访问，本地代码、图片和测试哈希一致。后续随文章主题补充配图。
