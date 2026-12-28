# 单元格格式

已上线 · [db14bbf](https://github.com/itfetter/itfetter-blog/commit/db14bbff5572d3f5ba71ef99e48f8bd9fec026b6)

## 范围与约定

单元格和选区支持底色及水平、垂直对齐。移入表格右侧空白隐藏悬停标尺。

涉及 `admin.js`、`markdown.js`、`styles.css`。

## 当时的验证与发布

双端本地、CI 和生产文件核对完成。Chrome 1280 桌面与 375 触屏模拟用隔离数据检查配色、清除、对齐、尺寸、Markdown 切换、预览、发布与重开，未用真机。

[PR #88](https://github.com/itfetter/itfetter-blog/pull/88) · [主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51535816754) · [镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51535816737)

[交接原文与验收边界](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L107-L109)

## 接手提示

检查 table-format 元数据与选区，区分单元格背景和文字高亮。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
