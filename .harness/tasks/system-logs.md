# 系统日志

已上线 · [fec47f5](https://github.com/itfetter/itfetter-blog/commit/fec47f56646f6a16976cb05bf85e40c54e8f6d75)

## 范围与约定

在站点设置下方独立显示系统日志，支持筛选、展开与按操作编号追溯。

涉及 `admin.js`、`diagnostics.js`、`diagnostics.py`、`server.py`、`studio.html`、`styles.css`。

## 当时的验证与发布

生产健康、文件、权限及日志读取已核对。隔离 Chrome 1280 和 375 宽触屏模拟实测菜单、组合筛选、重置、操作关联及展开，复查列表和详情截图，未用真机。未登录生产后台，登录后交互在隔离环境验收。

[PR #114](https://github.com/itfetter/itfetter-blog/pull/114) · [验证](https://github.com/itfetter/itfetter-blog/actions/runs/51941981069) · [构建](https://github.com/itfetter/itfetter-blog/actions/runs/51941981184)

[交接原文与验收边界](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L55-L57)

## 接手提示

排查先按北京时间和编号过滤，旧记录没有后来新增的字段。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
