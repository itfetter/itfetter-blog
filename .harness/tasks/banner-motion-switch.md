# 横幅单开关

已上线 · [3b68a41](https://github.com/itfetter/itfetter-blog/commit/3b68a41b03fca21d81c0184567c6e49a759c2be6)

## 范围与约定

后台预览跟随场景动效开关，前台仍尊重访客减少动态效果设置。

涉及 `admin.js`、`styles.css`。

## 当时的验证与发布

双端预览和线上前台偏好已核对。隔离 Chrome 1280×850 和 375×850 触屏模拟切换两种系统偏好和首页动效，目视冬夜开关截图，检查文章横幅播放、前台偏好及无横向溢出，未用真机。后台使用隔离数据验证，未登录生产后台。

[PR #110](https://github.com/itfetter/itfetter-blog/pull/110) · [验证](https://github.com/itfetter/itfetter-blog/actions/runs/51890144205) · [构建](https://github.com/itfetter/itfetter-blog/actions/runs/51890144214)

[交接原文与验收边界](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L63-L65)

## 接手提示

核对前后台差异时同时看站点开关和浏览器偏好。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
