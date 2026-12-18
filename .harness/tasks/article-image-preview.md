# 正文图片预览与原图

公开文章的正文上传图按需请求 WebP 预览，最大 1200×2400 像素。原图从图片链接在新标签页打开，动画及预览更大的情况使用原图。预览和原图都沿用媒体发布权限。

- 本地静态夹具在 Chrome Headless 的 1280×900 和 375×800 检查正文，分别截图目视检查。点击图片确认新标签页指向原图地址，对照预览 1200 像素和原图 1536 像素。
- 通过。[PR #60 的验证](https://github.com/itfetter/itfetter-blog/actions/runs/50218195584) 覆盖预览尺寸和体积、原图字节、撤回图片权限及公开正文链接。[主分支验证](https://github.com/itfetter/itfetter-blog/actions/runs/50218327865) 和 [镜像构建及冒烟检查](https://github.com/itfetter/itfetter-blog/actions/runs/50218327904) 通过。
- 已上线 `dcaa0bc`，Compose 固定镜像摘要 `sha256:7f9c8a6e798965a9e847a33da71f57b06f4fa2bdb519d63ed1560c5b73ccb6a0`。容器健康。取样的已公开上传图原图 712,502 字节，预览 WebP 41,020 字节，公网均返回 200，未登录后台内容返回 401。线上公开正文暂时没有图片，点击原图在隔离的本地双端及 CI 验证。本轮未写入生产文章或使用手机实机。
