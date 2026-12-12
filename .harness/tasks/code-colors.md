# 代码块识别与高亮

2026-12-13 · Codex · [PR #18](https://github.com/itfetter/itfetter-blog/pull/18)

- 阅读与预览按语法着色，文档编辑用 CSS 高亮层。语言标签优先，未标注时按常见语法推断 Python、JSON、JavaScript、TypeScript、SQL、Bash 和 YAML。短片段可能无法判断。行号独立于复制内容。
- [PR](https://github.com/itfetter/itfetter-blog/actions/runs/48995659154) 和 [主分支验证](https://github.com/itfetter/itfetter-blog/actions/runs/48995708749) 通过。Chrome 回归包括三种语言、HTML 字符转义与代码原文。本机 Chrome 样稿验证编辑器 JSON 切换到 Python、Markdown 往返、普通文本和深浅色。没有读写系统剪贴板，未实测旧浏览器编辑高亮。
- [镜像发布](https://github.com/itfetter/itfetter-blog/actions/runs/48995708729) 通过。db81a1e 容器健康，公网 Markdown 脚本和样式已更新，本地文件哈希一致。后续按实际代码样本补充语言规则。
