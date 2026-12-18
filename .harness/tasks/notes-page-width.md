# 对齐笔记页面宽度

笔记列表和外层容器单独限制为 760 像素，横幅与筛选栏随外层一起变窄。移除这两个限制，三个栏目复用站点容器，展开的笔记正文沿用 720 像素阅读宽度。

- Chrome Headless 在 1280×900 对比三个栏目，横幅均为 1080 像素，笔记正文为 720 像素。在 375×800 三个横幅均为 343 像素，笔记正文为 335 像素。双端逐张检查列表和展开截图，实测分类筛选、展开及页面无横向溢出。
- 通过。[PR #62 验证](https://github.com/itfetter/itfetter-blog/actions/runs/50220883099)、[主分支验证](https://github.com/itfetter/itfetter-blog/actions/runs/50221077003)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/50221077066)均通过。
- 已上线 `c8598a8`，镜像摘要 `sha256:28dabd9ca8d82cf3dfa50edc5f6d1846dc9ee5a05a0194f7026b295f57e0fb1f`，容器健康。公网 Chrome 在相同桌面和手机视口量得相同结果，等待插画加载后逐张检查列表和展开截图，并实测分类筛选和展开。未使用手机实机。
