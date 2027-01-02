# 跨分类集中移动

Codex [PR #149](https://github.com/itfetter/itfetter-blog/pull/149) 合入 00749938b6aac664f0b43a13ea8212fe7e4860f0。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/53295227984)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/53295330177)、[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/53295330180)通过，含跨分类 HTTP 回归、无效批次不写入及浏览器流程。未收到本版部署授权，未上线，待用户验收。分类管理顶部列出本组全部文章或笔记，搜索和分类筛选保留多选，一次提交到同一目标。POST /admin/content categories move 扩展 sources 按来源分类传 ID，兼容 key/ids，校验整批，分属不同分类的草稿独立可选。验收双端跨分类、过滤、取消、原入口及无效批次。

Chrome 隔离后台桌面 1280×780、手机模拟 375×780，文章和笔记均复查列表、全部内容弹窗和已选核对截图，无溢出遮挡。原入口搜索、取消、两项移动通过。新入口从 A、B 各选一项，目标 A 提示只移一项，改 C 后仅看已选显示两项，提交后计数 -1、-1、+2。未用真机，生产未操作。
