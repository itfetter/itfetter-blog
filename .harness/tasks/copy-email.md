# 关于页复制邮箱

Codex 已上线。点击联系卡只复制 profile.email，不打开邮件应用。双端检查反馈和分享链接，接口不变。

Chrome 1280×860 和手机模拟 375×860 点击邮箱、分享，拦截 writeText 检查两种参数，截图复查成功反馈及地址恢复。拒绝访问时提供手动复制，未实测权限拒绝。

[PR #122](https://github.com/itfetter/itfetter-blog/pull/122) 合入 8bdafa6，[检查](https://github.com/itfetter/itfetter-blog/actions/runs/52247082134)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52247198998)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52247198915)通过。已上线，容器健康，index.html 摘要一致，公网双端模拟复查通过，未写系统剪贴板。
