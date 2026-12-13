# DeepSeek 封面正文分析

2026-12-14 · 后台文章封面使用当前编辑器 Markdown，空正文沿用标题和摘要，超过 2400 个 Unicode 码点取首中尾各 798 个并用省略号分隔。POST /admin/cover 可选 body，不变更存储。仅点击 AI 生成时调用。

本机隔离 Chrome 375×820 深色及 1280×920 浅色查看封面弹窗，长文和空正文重试验证，修正空正文发送提示后复查无截断。

[PR #51](https://github.com/itfetter/itfetter-blog/actions/runs/49131901317) 通过，主分支重试测试误点未移除的旧弹窗。[PR #52](https://github.com/itfetter/itfetter-blog/actions/runs/49132145272) 只修正等待条件，[主分支](https://github.com/itfetter/itfetter-blog/actions/runs/49132226648) 通过。部署生产文件相同的 [144f969 镜像](https://github.com/itfetter/itfetter-blog/actions/runs/49131974081)，容器健康，未登录 POST 返回 401。

生产容器使用相同标题与摘要调用两次真实 DeepSeek，读书正文得到 books「阅读卡片索引」，性能正文得到 chart「性能追踪折线图」。未写入生产文章，未做真机或生产后台登录测试。
