# 归档缩略图与延迟加载

线上 Chrome 普通刷新归档，十张封面约 5.3 秒全部显示。取样的上传 PNG 为 712,502 字节，单独请求约 0.96 秒。内置封面亦发送完整文件。

归档使用 320 像素内置缩略图，上传封面通过原媒体地址的 `size=thumbnail` 参数请求 WebP，在封面进入视口后才发出请求。缩略图请求沿用公开图片的发布检查，回退路径使用同一张原图。上传原图留在持久化目录，启用 Pillow 的运行实例在内存中复用生成的缩略图。

- 已执行。Chrome Headless 使用本地静态样稿，在 1280×900 和 375×800 分别加载 5 张和 2 张首屏封面，其余封面在滚动进入视口后加载。双端逐张检查截图，操作了滚动、主题筛选和打开文章。
- 已执行。Node 检查 Markdown 脚本和前台内联脚本语法，Git 检查差异中的空白问题。
- 通过。[PR #56](https://github.com/itfetter/itfetter-blog/pull/56) 的 [Verify blog](https://github.com/itfetter/itfetter-blog/actions/runs/50210625467) 验证上传图尺寸、草稿与撤回后的访问权限，以及滚动加载和失败回退。[主分支验证](https://github.com/itfetter/itfetter-blog/actions/runs/50210856540) 和 [镜像构建与冒烟检查](https://github.com/itfetter/itfetter-blog/actions/runs/50210856475) 通过。
- 已上线 `b7c5a49`。Compose 固定镜像摘要 `sha256:c42fb0e49ff869a32206167d08bf59cf321324e111a5e8bac567414bc2426cbf`。容器健康，公网首页和两类缩略图返回 200，未登录的后台内容接口返回 401。取样的内置 JPG 从 118,996 字节降至 24,747 字节，上传 PNG 从 712,502 字节降至 7,862 字节。线上 Chrome 普通刷新约 0.57 秒观察到 3 张首屏封面，当时另有 7 张尚未请求，滚动到底后最后一张正常显示。本轮未使用手机实机，未写入生产文章。
