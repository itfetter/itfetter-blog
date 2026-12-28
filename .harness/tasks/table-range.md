# 表格拖选与粘贴空行

已上线 · [09fa582](https://github.com/itfetter/itfetter-blog/commit/09fa582a16d6fe6fbea4cc14a623317eacba903d)

## 范围与约定

表格跨格拖选可批量设格式。粘贴只重建受影响块，保留相邻空段。

涉及 `admin.js`、`styles.css`。

## 当时的验证与发布

双端本地、CI 和生产文件核对完成。本地隔离 Chrome 1280 和 375 宽检查正反向鼠标拖选、四格配色与对齐、选区外内容、预览发布重开；手机宽度用鼠标拖选、触屏操作工具栏。未使用真机或真实飞书剪贴板。

[PR #90](https://github.com/itfetter/itfetter-blog/pull/90) · [主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51538375175) · [镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51538375171)

[交接原文与验收边界](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L101-L105)

## 接手提示

复查时区分单格文字选择与矩形选择，粘贴用例保留标题前后的空段。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
