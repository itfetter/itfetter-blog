# PR #8 · 写作台列表、表单和排期控件

## 2026-12-23 桌面后台全宽

`20c1e0a` 已上线。761px 起仅对后台顶栏和管理工作区覆盖通用 1080px 上限，两侧各留 20px。保留原侧栏逻辑和手机布局。

隔离 Chrome 1280px 桌面可用视口 1265px，顶栏与工作区均为 1225px。文章编辑和列表页检查拖动、收展、刷新记忆及双击复位。375px 触控模拟后台宽 343px，顶部导航正常。前台归档页 1440px 和 375px 分别保持 1080px 和 343px。[自动检查](https://github.com/itfetter/itfetter-blog/actions/runs/51292291936)和[构建](https://github.com/itfetter/itfetter-blog/actions/runs/51292291997)通过。生产镜像 `sha256:2ff734a279938e2bc80cec8df593cf9e639857ed0d2bd0251ab5cf02308a4be9` 健康，styles.css 哈希与提交一致。

## 2026-12-23 侧栏收展与分隔线

`f6ad7a1` 已上线。按钮收起至 60px，再次点击恢复上次展开宽度，浏览器用 itfetter-sidebar-expanded-width 单独记录。原布局最低高度 75vh 导致短页面竖线中断，现按动态视口减去顶栏高度计算，底部留白移入工作区。

隔离 Chrome 1280 桌面拖至 135px，收起后刷新再展开恢复 135px，双击恢复 170px。短页和长列表均核对分隔线。375 触控模拟保留顶部导航。[检查](https://github.com/itfetter/itfetter-blog/actions/runs/51290786156) 和[构建](https://github.com/itfetter/itfetter-blog/actions/runs/51290786150)通过。生产镜像 `sha256:ed5ffae67744a7668f83d6096af764699d62f28272d02512a2961fe49268630c` 健康，三个文件哈希一致。

## 2026-12-23 后台侧栏

`11bb281` 已上线。桌面拖动右边线在 60–170px 调节，低于 128px 仅显示图标，双击恢复。左右方向键微调，Home 和 End 切换极值。浏览器 localStorage 的 itfetter-sidebar-width 保存偏好，760px 及以下沿用顶部导航。

隔离 Chrome 桌面 1280 实测拖动、刷新、双击恢复和编辑区增加 110px。375 触控模拟核对顶部导航和文章列表。[自动检查](https://github.com/itfetter/itfetter-blog/actions/runs/51289403025) 与[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51289402996)通过。生产镜像 `sha256:15aabdac13035c6818cf630574435c4f73cfc8a64d874acc3ba3f5b5f0ecc8d4` 健康，后台 HTML、脚本与样式哈希一致。

## 原 PR

- Gemini 实现，Codex 审查、联调与部署。[功能 PR](https://github.com/itfetter/itfetter-blog/pull/8)
- 调整后台登录、总览、列表筛选与行内操作、确认弹窗和表单样式。统一必填标记和输入提示，打开排期日历时将其滚入可见区域，正文为空时为 Markdown 导出提供提示。
- 沿用现有后端接口和数据格式。PR 中接入了上轮合并后的 `main` 历史，并保留上轮真实指针点击的图片回归。

## 验证与部署

- [PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/48096215413) 和 [主分支检查](https://github.com/itfetter/itfetter-blog/actions/runs/48096353949) 的语法、HTTP 和 Chrome 检查均通过。新增检查覆盖 375px 下后台总览、设置、列表、编辑页、排期日历，以及按 Esc 关闭日历并归还焦点。写入使用隔离数据，未执行手机实机和生产写入验证。
- `550d42d` 的 [镜像构建和发布](https://github.com/itfetter/itfetter-blog/actions/runs/48096353798) 已通过。生产容器健康，首页和公开内容返回 200，未登录后台内容接口返回 401。生产按提交标签运行。GHCR 直拉超时后，校验发布摘要 `sha256:41ba532782642c004bad96cd4cc47a46067a722067c0c04e9188a55a1d21ba86`、镜像层和导入后的镜像 ID，再切换容器。
