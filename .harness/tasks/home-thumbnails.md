# 首页最近文章缩略图

首页「最近文章」和归档共用封面缩略图与视口观察。列表封面进入视口才发出请求，正文图片继续使用原始地址。

- 本地 Chrome Headless 使用静态样稿。1280×900 初次加载 3 张列表封面，另外 3 张延迟。375×800 初次加载 2 张，另外 4 张延迟。
- 双端实际滚到列表末尾，确认 320 像素缩略图出现。分别目视检查首屏和滚动后截图，并从列表打开一篇带测试图的文章，确认正文仍加载 900 像素原图。
- 通过。[PR #58 的验证](https://github.com/itfetter/itfetter-blog/actions/runs/50212339484)、[主分支验证](https://github.com/itfetter/itfetter-blog/actions/runs/50212543053) 和 [镜像构建及冒烟检查](https://github.com/itfetter/itfetter-blog/actions/runs/50212543069)。
- 已上线 `1e9acd3`，Compose 固定镜像摘要 `sha256:692c2803ca007711f5b3bc1b6c54dcfa9a73ec3b8d99b572ba846cfc9a38a2eb`，容器健康。公网 Chrome 在相同视口分别观察到 3 张和 2 张首屏缩略图，滚动到最后一张后均正常显示，并逐张检查了双端截图。公网已发布的取样原图与缩略图返回 200，未登录后台内容返回 401。未用手机实机，未写入生产文章。
