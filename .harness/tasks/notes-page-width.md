# 笔记时间轴与页面宽度

## 2026-12-23 图文时间轴

- `56fee2f` 复用现有笔记编辑器和公开 notes 数据，按日期排列。正文前 3 张图进入时间轴，上传图使用预览尺寸并链接原图。无图时显示首段代码前 5 行。保留分类路由和笔记直达链接。收藏只存浏览器 localStorage 的 itfetter.notes。
- 桌面显示日历和主题索引，窄屏单列。日期清除按钮独立于日历，缩窄窗口后仍可清除。展开正文最大宽度 720px。
- 隔离后台粘贴并发布带图笔记，Chrome 1280、375、320 像素检查前台图文、筛选、空状态恢复、收藏、展开、专注阅读和 Esc、直达链接。公网同宽度复查现有文字与代码笔记，375 另验深色模式。手机为模拟视口，未向生产写入测试笔记。
- [验证](https://github.com/itfetter/itfetter-blog/actions/runs/51242909410)与[构建](https://github.com/itfetter/itfetter-blog/actions/runs/51242909446)通过。生产容器健康，镜像摘要 `sha256:0ae5770aa964181213691a6fc323b74edae67ab0ab0391b904aaa00ae1aeda24`。

## 早期宽度调整

笔记列表和外层容器单独限制为 760 像素，横幅与筛选栏随外层一起变窄。移除这两个限制，三个栏目复用站点容器，展开的笔记正文沿用 720 像素阅读宽度。

- Chrome Headless 在 1280×900 对比三个栏目，横幅均为 1080 像素，笔记正文为 720 像素。在 375×800 三个横幅均为 343 像素，笔记正文为 335 像素。双端逐张检查列表和展开截图，实测分类筛选、展开及页面无横向溢出。
- 通过。[PR #62 验证](https://github.com/itfetter/itfetter-blog/actions/runs/50220883099)、[主分支验证](https://github.com/itfetter/itfetter-blog/actions/runs/50221077003)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/50221077066)均通过。
- 已上线 `c8598a8`，镜像摘要 `sha256:28dabd9ca8d82cf3dfa50edc5f6d1846dc9ee5a05a0194f7026b295f57e0fb1f`，容器健康。公网 Chrome 在相同桌面和手机视口量得相同结果，等待插画加载后逐张检查列表和展开截图，并实测分类筛选和展开。未使用手机实机。
