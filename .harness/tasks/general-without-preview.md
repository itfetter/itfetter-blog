# 基本信息与横幅分工

Codex 已上线。移除基本信息重复预览，说明站点资料用途，首页横幅统一由页面横幅管理。保持 /admin/content settings 及 banners 数据结构和留空回退。桌面手机验证保存、预览、刷新及数据保留。

本地 Node 语法通过。隔离 Chrome 1280×900、375×900 模拟，逐张查看基本信息与首页横幅实时预览，布局正常无横向溢出。临时脚本修正滚动条宽度判断和保存按钮选择器后，两端保存自定义横幅、再保存站点简介、刷新核对两项横幅文案保留通过。未用真机。

首次 CI 52435953323 仍在基本信息读取已移除的预览，改在横幅页检查长标题实时更新，基本信息检查未保存提示。

[PR #128](https://github.com/itfetter/itfetter-blog/pull/128) 合入并上线 a8cbcc309d86632e69b95d6ab63b93fda995026f。[复验](https://github.com/itfetter/itfetter-blog/actions/runs/52436196243)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52436300731)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52436300723)通过。生产健康，首页、后台入口可达，admin.js 与 styles.css 摘要一致。未登录生产后台改数据，用户验收待定。
