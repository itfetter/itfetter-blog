# 笔记发布操作

- Codex 实现。笔记发布设置显示只读状态。保存草稿、发布、发布更新、撤回和定时发布各有明确入口。
- 发布和撤回复用确认弹窗。已发布笔记可发布更新，撤回后保留已保存内容及首次发布日期。
- 回归覆盖 375px 下保存草稿、取消发布、确认发布、撤回及同一条笔记的公开可见性。定时发布沿用现有服务端约束。
- [PR #10](https://github.com/itfetter/itfetter-blog/pull/10) 的 [PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/48109151283) 与 [主分支检查](https://github.com/itfetter/itfetter-blog/actions/runs/48109296198) 均通过。Chrome 检查使用隔离数据。本地存储检查另核对排期、立即发布清除排期、撤回后保留正文与首次发布日期。
- `7a2bfca` 已使用[发布镜像](https://github.com/itfetter/itfetter-blog/actions/runs/48109296436)部署。已校验镜像摘要 `sha256:885ae450de8b129b022f62fefdeef9ad232e888666bb6ffe1e94e6783825390f`、生产镜像 ID 和容器内的新版脚本。生产容器健康，首页和公开内容返回 200，未登录的后台内容接口返回 401。未在生产环境写入测试笔记。
