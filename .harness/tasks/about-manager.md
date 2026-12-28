# 关于页管理

Codex 已上线。保留旧设置，独立管理介绍、头像、工具、命令、联系方式和模块。工具列表与 stack 同源，桌面和手机实时预览。验收双端、保存重开、旧数据、CI 与生产。

## 验证记录

复用 /admin/content，collection=about 保存 profile、about 和 github。旧数据默认沿用原工具，邮箱为 itfetterit@gmail.com。删除 Issues 入口及说明，contact 与联系卡共用邮箱。终端自定义回复仅作文本。
Chrome 隔离数据 1280×860 和 375×860 模拟手机，检查管理、预览、工具、前台联系卡。修改工具、隐藏恢复、stack、保存后公开读取、contact 和 mailto 通过。修正联系卡留白与排序按钮样式。HTTP 通过，覆盖匿名拒绝、保留命令冲突、站点保存保留资料。排序和样式调整后双端复查通过。

[PR #121](https://github.com/itfetter/itfetter-blog/pull/121) 合入 f5de849。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/52245336401)、[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/52245434993)、[镜像](https://github.com/itfetter/itfetter-blog/actions/runs/52245434936)通过。生产容器健康，五个运行文件摘要一致。公网 1280 和 375 宽 Chrome 复查 stack、contact 与邮箱卡通过。未用真机，未写生产后台。
