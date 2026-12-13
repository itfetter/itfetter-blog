# 文章封面上传

2026-12-13 · Codex · [PR #29](https://github.com/itfetter/itfetter-blog/pull/29)

- 文章标题下展示封面，复用图片上传接口与 cover、coverAlt 字段。自动候选按标题和摘要匹配，首页跳过已使用的候选图。已发布文章需发布更新才会对外生效。
- Chrome 隔离数据 1280×920 浅色、375×820 深色检查新建、自动候选、自定义和移除，手机操作换行正常，未见遮挡。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/49062880470) 和 [主分支](https://github.com/itfetter/itfetter-blog/actions/runs/49062946063) 通过，包含错误文件重试及草稿重开核对封面与正文图。
- [镜像](https://github.com/itfetter/itfetter-blog/actions/runs/49062945982) 发布成功，2d19d79 容器健康，首页、公开数据、清单图、后台脚本与样式已核对，未登录管理数据请求返回 401。未做生产写入或真机测试。已完成，无待办。
