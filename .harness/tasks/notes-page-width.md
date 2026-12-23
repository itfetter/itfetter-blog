# 笔记时间轴与页面宽度

## 2026-12-23 示例配图与移除收藏

- `edcfbc9` 为搜索焦点、模型对比、手机检查、Markdown 导出四条示例提供默认图。仅匹配指定 ID 且标记为示例的笔记，正文已有图片或代码块时优先使用正文。未修改数据库。移除书签、收藏筛选和本地收藏读写，旧浏览器数据不再使用。
- [首次验证](https://github.com/itfetter/itfetter-blog/actions/runs/51260875250)在浏览器测试中提前调用 loaded。`7ccb7fd` 仅将函数初始化移到首次调用前，[复验通过](https://github.com/itfetter/itfetter-blog/actions/runs/51261059997)。测试文件不参与镜像构建，部署使用 [edcfbc9 构建](https://github.com/itfetter/itfetter-blog/actions/runs/51260875125) 的 `sha256:54d9891eda2eae77e197031cea7080374931241afe0dbf3a070f6fc4a62b77b5`，生产容器健康。
- 本地及公网 Chrome 1280、375、320 像素检查四张图加载、两条代码预览、收藏入口移除、筛选、搜索空状态、专注阅读和 Esc。桌面另验日期筛选，375 另验深色模式。手机为模拟视口。

## 2026-12-23 图文时间轴

- `56fee2f` 复用现有笔记编辑器和公开 notes 数据，按日期排列。正文前 3 张图进入时间轴，上传图使用预览尺寸并链接原图。无图时显示首段代码前 5 行。保留分类路由和笔记直达链接。
- 桌面显示日历和主题索引，窄屏单列。日期清除按钮独立于日历，缩窄窗口后仍可清除。展开正文最大宽度 720px。
- 隔离后台粘贴并发布带图笔记，Chrome 1280、375、320 像素检查前台图文、筛选、空状态恢复、收藏、展开、专注阅读和 Esc、直达链接。公网同宽度复查现有文字与代码笔记，375 另验深色模式。手机为模拟视口，未向生产写入测试笔记。
- [验证](https://github.com/itfetter/itfetter-blog/actions/runs/51242909410)与[构建](https://github.com/itfetter/itfetter-blog/actions/runs/51242909446)通过。生产容器健康，镜像摘要 `sha256:0ae5770aa964181213691a6fc323b74edae67ab0ab0391b904aaa00ae1aeda24`。

## 早期宽度调整

笔记列表和外层容器单独限制为 760 像素，横幅与筛选栏随外层一起变窄。移除这两个限制，三个栏目复用站点容器，展开的笔记正文沿用 720 像素阅读宽度。

- Chrome Headless 在 1280×900 对比三个栏目，横幅均为 1080 像素，笔记正文为 720 像素。在 375×800 三个横幅均为 343 像素，笔记正文为 335 像素。双端逐张检查列表和展开截图，实测分类筛选、展开及页面无横向溢出。
- 通过。[PR #62 验证](https://github.com/itfetter/itfetter-blog/actions/runs/50220883099)、[主分支验证](https://github.com/itfetter/itfetter-blog/actions/runs/50221077003)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/50221077066)均通过。
- 已上线 `c8598a8`，镜像摘要 `sha256:28dabd9ca8d82cf3dfa50edc5f6d1846dc9ee5a05a0194f7026b295f57e0fb1f`，容器健康。公网 Chrome 在相同桌面和手机视口量得相同结果，等待插画加载后逐张检查列表和展开截图，并实测分类筛选和展开。未使用手机实机。
