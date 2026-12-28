# 阅读页代码块换行

已上线 · [cb33b05](https://github.com/itfetter/itfetter-blog/commit/cb33b051a202915e41dc7a9a0e30aa08b62aaefb)

## 范围与约定

文章与笔记阅读页的代码块可独立切换自动换行，保留复制入口。

涉及 `admin.js`、`index.html`、`markdown.js`、`styles.css`。

## 当时的验证与发布

双端本地、CI、生产文件摘要已核对。Chrome 1280×900 和 375×900 触屏模拟均操作并查看文章、展开笔记、专注阅读与后台预览，长链接可换行和还原，空行编号、相邻代码块正常。未用真机。

[PR #82](https://github.com/itfetter/itfetter-blog/pull/82) · [主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51528012214) · [镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51528012202)

[交接原文与验收边界](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L121-L123)

## 接手提示

检查长行、行号和原文复制，不把视觉换行写入内容。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
