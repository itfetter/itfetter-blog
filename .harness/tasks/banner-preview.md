# 横幅预览

已上线，后续调整 · [9fd29e4](https://github.com/itfetter/itfetter-blog/commit/9fd29e45dc2e46a68b9d0059f8af2b762cb22331)

## 范围与约定

把季节、昼夜和场景动效移到预览下方，曾允许临时播放。

涉及 `admin.js`、`styles.css`。

## 当时的验证与发布

双端隔离预览、生产文件及前台系统偏好已核对。Chrome 隔离数据 1280×850 和 375×850 触屏模拟均操作冬夜和夏夜播放、暂停，检查关闭状态临时播放、切换文章再返回、前台两种系统偏好。线上首页双端模拟 reduce 隐藏、no-preference 显示，未登录生产后台或修改线上设置。

[PR #108](https://github.com/itfetter/itfetter-blog/pull/108) · [主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51727817019) · [构建](https://github.com/itfetter/itfetter-blog/actions/runs/51727817032)

[交接原文与验收边界](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L67-L69)

## 接手提示

独立播放已由[单开关](banner-motion-switch.md)替代，保留控件位置。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
