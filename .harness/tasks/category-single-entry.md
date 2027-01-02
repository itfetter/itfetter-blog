# 分类移动入口精简

Codex [PR #152](https://github.com/itfetter/itfetter-blog/pull/152) 已合入 979db3e51af03dad7f12f29c97d39dc608bea1d5。[PR](https://github.com/itfetter/itfetter-blog/actions/runs/53315318746)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/53315409753)、[镜像](https://github.com/itfetter/itfetter-blog/actions/runs/53315409698)通过。本版未单独授权部署，尚未上线，待用户验收。文章及笔记分类行移除移动按钮，保留排序、编辑、删除与顶部批量改分类。POST /admin/content categories move 的 sources 契约不变。验收双端行操作、筛选与跨分类提交。

本地 node --check 通过。Chrome 隔离数据桌面 1280×780、手机模拟 375×780，逐张目视文章及笔记列表和批量弹窗共八图，无重复按钮、遮挡或横溢。上下排序往返、编辑与删除打开取消、搜索全选取消、跨分类勾选、仅看已选、提交与计数均通过。未用真机，未重测拖动手势。
