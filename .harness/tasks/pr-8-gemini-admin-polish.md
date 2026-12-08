# PR #8 · 写作台列表、表单和排期控件

- Gemini 实现，Codex 审查、联调与部署。[功能 PR](https://github.com/itfetter/itfetter-blog/pull/8)
- 调整后台登录、总览、列表筛选与行内操作、确认弹窗和表单样式。统一必填标记和输入提示，打开排期日历时将其滚入可见区域，正文为空时为 Markdown 导出提供提示。
- 沿用现有后端接口和数据格式。PR 中接入了上轮合并后的 `main` 历史，并保留上轮真实指针点击的图片回归。

## 验证与部署

- [PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/48096215413) 和 [主分支检查](https://github.com/itfetter/itfetter-blog/actions/runs/48096353949) 的语法、HTTP 和 Chrome 检查均通过。新增检查覆盖 375px 下后台总览、设置、列表、编辑页、排期日历，以及按 Esc 关闭日历并归还焦点。写入使用隔离数据，未执行手机实机和生产写入验证。
- `550d42d` 的 [镜像构建和发布](https://github.com/itfetter/itfetter-blog/actions/runs/48096353798) 已通过。生产容器健康，首页和公开内容返回 200，未登录后台内容接口返回 401。生产按提交标签运行。GHCR 直拉超时后，校验发布摘要 `sha256:41ba532782642c004bad96cd4cc47a46067a722067c0c04e9188a55a1d21ba86`、镜像层和导入后的镜像 ID，再切换容器。
