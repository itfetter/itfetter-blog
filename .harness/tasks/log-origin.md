# 日志来源与版本

已上线 · [92c4bd2](https://github.com/itfetter/itfetter-blog/commit/92c4bd23ee949150f8d48efbb16c15bafe57bd67)

## 范围与约定

记录来源、UA、认证失败原因与构建版本，仅信任本机代理覆盖的地址头。

涉及 `.github/workflows/publish-image.yml`、`admin.js`、`diagnostics.py`、`server.py`。

## 当时的验证与发布

生产两笔验收请求已核对来源与版本。隔离 Chrome 1280、375 触屏模拟检索错误密码、展开并目视核对五类字段及长 UA，无横向溢出，未用真机。

[PR #116](https://github.com/itfetter/itfetter-blog/pull/116) · [验证](https://github.com/itfetter/itfetter-blog/actions/runs/51943696503) · [构建](https://github.com/itfetter/itfetter-blog/actions/runs/51943696479)

[交接原文与验收边界](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L51-L53)

## 接手提示

区分推断来源和已验证身份，无凭据时不能倒推究竟何时退出。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
