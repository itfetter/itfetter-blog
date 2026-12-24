# 编辑器代码块工具栏

## 文章与笔记正文间距

后台卡片的 14px 字号覆盖正文，单段富文本换行也可能被转成分段。正文继承阅读字号，行高 1.8，段后 8px。单段含 br 时保留段内换行，回归见 blog_browser.cjs。

本地隔离 Chrome 1280×900 和 375×900 触屏模拟均操作并查看文章和笔记编辑、预览、本地发布截图。模拟飞书 HTML 粘贴、加粗、Enter 分段、Shift+Enter 换行，核对 Markdown 和前台文章、展开笔记。修正后行高分别为 30.6、28.8px，未见正文溢出。未使用飞书客户端或真机。

[PR #74](https://github.com/itfetter/itfetter-blog/pull/74) 合入 d769ed3，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51497318253)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51497318169)通过。已部署 sha256:2baa64cbd8520e0b18f793612fc2aa86b7e431d8e07aa72058f4ce0524aacb06，容器健康，两个变更资源摘要与主线一致。生产未写测试内容。

## 2026-12-23 全选提示

`cd20257` 已上线。首次选中代码块提示再按可选全文，选区改变或 4.5 秒后隐藏。文章和笔记共用浏览器 localStorage 键 itfetter-hide-select-all-hint。隔离 Chrome 1280 桌面和 375 手机模拟均验证提示、第二次全选及关闭提醒后继续使用快捷键。[检查](https://github.com/itfetter/itfetter-blog/actions/runs/51304297677)和[构建](https://github.com/itfetter/itfetter-blog/actions/runs/51304297624)通过。生产镜像 `sha256:aa7f62eda276e2fa81f907bd6916ba19e855db5167eff153a58a98fa5ddeb7a2` 健康，脚本和样式哈希一致。

## 2026-12-23 代码块分步全选

`f4376d1` 已上线。文章、笔记的文档编辑模式共用一个可编辑区，浏览器原生全选会跨越代码块。现在光标或选区在同一代码块时，Ctrl+A 或 Cmd+A 先选择该块，保持该选区再按才选择正文。忽略按住产生的自动重复，普通段落沿用原生行为。

隔离 Chrome 1280 桌面和 375 手机模拟发送 Ctrl+A、Ctrl+C，验证多代码块的选区、剪贴板、替换及普通段落全选。未测真机及 Mac。[回归检查](https://github.com/itfetter/itfetter-blog/actions/runs/51302110098)和[构建](https://github.com/itfetter/itfetter-blog/actions/runs/51302110128)通过。生产镜像 `sha256:015e4666761b687792899d1cb2bdbe0d2923e208a3b5b343046067c63163dd71` 健康，admin.js 哈希与提交一致。

## 2026-12-23 正文格式

`d0214f4` 已上线。浏览器 formatBlock 把 pre 改为 p 时保留内层 code，导致后续输入仍为小号等宽字。现在切回正文时使用纯文本新建段落。文章和笔记选中文字后可按 Tₓ 清除行内格式及链接。粘贴外部富文本时去除文字及背景颜色，沿用博客字体字号，保留标题、加粗和 HTTP(S) 链接。

隔离 Chrome 1280 桌面、375 触控模拟分别核对文章和笔记输入、模拟飞书 HTML 粘贴、清除行内代码和截图。未读取用户实际剪贴板。[自动验证](https://github.com/itfetter/itfetter-blog/actions/runs/51287872685) 包括转换后输入及链接、加粗回读。[生产镜像](https://github.com/itfetter/itfetter-blog/actions/runs/51287872760) `sha256:07eb337eb629a1aaf3f433e14f629e448c121c22b5eb81671e543df8a58f7c9d` 健康，admin.js、markdown.js 和 styles.css 哈希一致。未修改生产稿件。

## 2026-12-23 自动换行和复制

- `018423f` 文章与笔记共用文档编辑工具栏，放在可编辑区之外。每块独立切换软换行，续行不增加行号，复制读取原始代码。重新打开默认横向滚动。
- 隔离后台 Chrome 1280、375、320 像素实测两个文章代码块、长链接、空行和缩进，核对剪贴板、Markdown 源码及保存后的草稿正文，手机为触控模拟。CI 覆盖笔记代码块切换和语言选择。
- [验证](https://github.com/itfetter/itfetter-blog/actions/runs/51273369761)和[构建](https://github.com/itfetter/itfetter-blog/actions/runs/51273369653)通过。生产容器健康，镜像 `sha256:3f280a90c9bc30281f1e702beb22e996c5ffbc6d3a9eed1392ae534efe5db154`。admin.js、styles.css 的 SHA-256 与提交一致。未登录生产后台，未操作站主草稿。

## 代码语言菜单

2026-12-13 · Codex · [PR #20](https://github.com/itfetter/itfetter-blog/pull/20)

- 无标签代码块默认自动识别。手动选择会写入 Markdown 围栏，切回自动后移除标签。下拉框独立于正文，兼容已有语言标签。文章和笔记共用编辑器，预览与公开页只展示语言。
- [PR](https://github.com/itfetter/itfetter-blog/actions/runs/48997733261) 和 [主分支](https://github.com/itfetter/itfetter-blog/actions/runs/48997785535) 通过。375px Chrome 用笔记验证 JSON 自动识别、切换 Python 和恢复自动、Markdown 内容。另用本机 Chrome 样稿检查窄屏深色与桌面浅色。未在生产写入，未单独实测真机原生选项面板。
- [镜像发布](https://github.com/itfetter/itfetter-blog/actions/runs/48997785385) 通过。容器健康，新菜单代码已核对，本地代码和测试与主分支哈希相同。后续按实际代码样本扩充语言。
