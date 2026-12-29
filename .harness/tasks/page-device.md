# 页面设置双端实时预览

Codex 已上线。四页复用关于预览宽度选择，切换设备不写 settings，不影响草稿。验证真实布局、切页、保存、CI 和上线。

隔离 Chrome 桌面 1280×900 和手机模拟 375×900，五页分别实切 1140/375 并检查视口，不触发脏状态。文章标题、首页侧栏预览、切页保留及保存通过。目视双端五页和首页反向设备共 12 图，无横向溢出，选择器和保存栏可见。抽取 CI 用例初次同址 hash 导航未刷新，随后桌面宽度与手机断言不符，改用独立地址和原 375 视口复验通过。未用真机。

[PR #139](https://github.com/itfetter/itfetter-blog/pull/139) 已上线 8761034cd93a493b39fb50f72765316f4c8ffc24。[PR 验证](https://github.com/itfetter/itfetter-blog/actions/runs/52498690804)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52498862471)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52498862436)通过。服务健康，首页、后台及预览入口可达，admin.js、index.html、styles.css 摘要匹配。未写生产设置，待用户验收。
