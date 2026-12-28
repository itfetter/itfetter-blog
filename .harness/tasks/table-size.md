# 表格尺寸

已上线，后续调整 · [9c2dff4](https://github.com/itfetter/itfetter-blog/commit/9c2dff4498ef60106aec4b2ea84d480c92daed8e)

## 范围与约定

用 table-size 注释保存像素列宽、行高，自动高度为零。

涉及 `admin.js`、`markdown.js`、`styles.css`。

## 当时的验证与发布

双端本地、CI 和生产文件核对完成。Chrome 1280×900 鼠标和 375×900 触屏模拟均检查文章、笔记拖动、撤销重做、Markdown 切换、预览、隔离发布和重新打开。未用真机。

[PR #84](https://github.com/itfetter/itfetter-blog/pull/84) · [主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51529332504) · [镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51529332622)

[交接原文与验收边界](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L115-L119)

## 接手提示

拖动入口后续改到[标尺](table-rail-resize.md)，原始尺寸格式沿用。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
