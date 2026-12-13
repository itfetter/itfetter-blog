# 代码语言菜单

2026-12-13 · Codex · [PR #20](https://github.com/itfetter/itfetter-blog/pull/20)

- 无标签代码块默认自动识别。手动选择会写入 Markdown 围栏，切回自动后移除标签。下拉框独立于正文，兼容已有语言标签。文章和笔记共用编辑器，预览与公开页只展示语言。
- [PR](https://github.com/itfetter/itfetter-blog/actions/runs/48997733261) 和 [主分支](https://github.com/itfetter/itfetter-blog/actions/runs/48997785535) 通过。375px Chrome 用笔记验证 JSON 自动识别、切换 Python 和恢复自动、Markdown 内容。另用本机 Chrome 样稿检查窄屏深色与桌面浅色。未在生产写入，未单独实测真机原生选项面板。
- [镜像发布](https://github.com/itfetter/itfetter-blog/actions/runs/48997785385) 通过。容器健康，新菜单代码已核对，本地代码和测试与主分支哈希相同。后续按实际代码样本扩充语言。
