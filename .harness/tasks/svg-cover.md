# DeepSeek 自由设计

已上线 · [223c98a](https://github.com/itfetter/itfetter-blog/commit/223c98a0662b58e1d4c935e3f73ceaf3c74e3a2a)

## 范围与约定

智能模板与自由设计共用密钥。SVG 只作预览，选用后上传 PNG。

涉及 `admin.js`、`server.py`、`styles.css`。

## 当时的验证与发布

使用测试标题真实生成一次。隔离 Chrome 1200×690 和手机模拟 375×760 选用 PNG，320×544 暗色取消保留原图。未在生产后台重复生成。

[PR #119](https://github.com/itfetter/itfetter-blog/pull/119) · [主线检查](https://github.com/itfetter/itfetter-blog/actions/runs/52214371368) · [构建](https://github.com/itfetter/itfetter-blog/actions/runs/52214371428)

[交接原文与验收边界](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L5-L11)

## 接手提示

模型拒绝或绘图异常时检查 static_svg 和返回格式，保留上次预览。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
