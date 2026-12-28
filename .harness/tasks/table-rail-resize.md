# 表头拖动

已上线 · [209b4c1](https://github.com/itfetter/itfetter-blog/commit/209b4c19396ba8d505139c1e51671cbcb3303f5d)

## 范围与约定

只允许在字母栏、行号栏分隔线上拖动尺寸，正文区域保留文字与单元格选择。

涉及 `admin.js`、`styles.css`。

## 当时的验证与发布

双端本地、CI 和生产文件核对完成。隔离 Chrome 1280 桌面和 375 触屏模拟检查实际拖动、正文边界、跨格选择、预览发布和重开。复查截图，桌面蓝线仅位于行列标，手机可连续调整，未用真机。

[PR #92](https://github.com/itfetter/itfetter-blog/pull/92) · [主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51542271696) · [镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51542271757)

[交接原文与验收边界](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L97-L99)

## 接手提示

尺寸持久化见[表格尺寸](table-size.md)，不要恢复表体边缘拖动。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
