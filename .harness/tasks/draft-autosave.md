# 文章与笔记自动保存

已上线 · [cf54b8a](https://github.com/itfetter/itfetter-blog/commit/cf54b8af51c5cae5a4703fed3b088c36e1e9e38f)

## 范围与约定

文章和笔记手动存草稿后才自动保存。已发布修订独立，排期仍手动。

涉及 `admin.js`、`content_store.py`。

## 当时的验证与发布

双端模拟与 CI 通过，生产容器健康。隔离 Chrome 1280 和 375 手机模拟逐张目视文章和笔记底栏，首次点击前无编号，保存后编辑、重载重开、再次自动保存均沿用原编号。未使用真机。

[验证](https://github.com/itfetter/itfetter-blog/actions/runs/52121790557) · [构建](https://github.com/itfetter/itfetter-blog/actions/runs/52121790608)

[交接原文与验收边界](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L27-L33)

## 接手提示

排查丢稿先看草稿编号、联网重试和最后一次成功响应。关闭页面前最后一笔不保证落盘。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
