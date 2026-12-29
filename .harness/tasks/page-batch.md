# 页面设置统一保存

Codex 已上线。五页切换保留草稿，复用 /admin/content settings 提交可选 aboutPage，统一校验写入。双端验收预览、跨页保存、失败重试。

隔离 Chrome 1280×900、375×900 模拟逐张看首页、关于及底部保存栏六图，无横向溢出或遮挡。五页改标题、关于设置无效启动命令、回首页提交失败，检查旧值未变，修正后从关于保存、刷新读取五页均通过。未用真机。默认 Python 缺 Pillow，完整 HTTP 测试交 CI。

[PR #132](https://github.com/itfetter/itfetter-blog/pull/132) 上线 4aa534f9f46d54bc4a1379148f213f71a0ce7710。[PR](https://github.com/itfetter/itfetter-blog/actions/runs/52462547176)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52462703013)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52462703074)通过。首次部署摘要检查中止，核实旧版本及配置摘要后复验成功。服务健康、首页后台入口可达，admin.js 和 content_store.py 摘要一致，未写生产设置。待用户验收。
