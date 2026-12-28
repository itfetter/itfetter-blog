# 请求日志

已上线，后续调整 · [bd9d3a4](https://github.com/itfetter/itfetter-blog/commit/bd9d3a4a91e2fc89df46eafa315447d9f0860afe)

## 范围与约定

以请求编号关联脱敏日志，客户端操作编号只作线索，不记录正文和凭据。

涉及 `admin.js`、`diagnostics.js`、`diagnostics.py`、`index.html`、`server.py`、`studio.html`。

## 当时的验证与发布

生产健康、权限和两笔请求落盘已核对。隔离 Chrome 375 和 1280 宽度模拟点击后脚本报错及点赞 404，目视入口和详情，核对筛选、编号关联和无横向溢出。未用真机。未登录生产后台，日志详情和模拟异常在隔离环境验证。

[PR #112](https://github.com/itfetter/itfetter-blog/pull/112) · [验证](https://github.com/itfetter/itfetter-blog/actions/runs/51922991728) · [镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51922991720)

[交接原文与验收边界](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L59-L61)

## 接手提示

旧的 200 条查看方式由[系统日志](system-logs.md)替代，前端异常字段见[横幅降级](banner-fallback.md)。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
