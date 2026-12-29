# 首页侧栏卡片归入页面设置

Codex 已上线。保留 #banners 和 /admin/content settings 字段，基本信息只管站点资料，页面设置首页管理卡片。验收桌面手机实时文图、隐藏、切页和保存刷新。

Node 语法、隔离 Chrome 1280×900 和 375×900 模拟通过。目视基本信息、首页横幅、侧栏表单及预览，桌面左右、手机上下，无横向溢出。明确横幅留空回退说明后复查双端。标题留空隐藏、文图更新、移除上传、切笔记返回、保存后修改站点简介并刷新，横幅和卡片保留。未用真机。

[PR #129](https://github.com/itfetter/itfetter-blog/pull/129) 合入并上线 449d8128b602f99ee163bc21e51f269300fd5619。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/52438048384)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52438249506)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52438249613)通过。生产健康，首页、后台入口可达，admin.js 与 styles.css 摘要一致。未登录生产后台改数据，用户验收待定。
