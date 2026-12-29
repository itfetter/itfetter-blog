# 关于设置常驻保存栏

Codex 已上线。五页共用底部保存栏，保留 settings 和 aboutPage 统一提交。验收双端切页、滚动、保存和线上样式。

关于表单与统一保存表单同级，原吸附范围排除了关于内容，手机还覆盖成 static。让共用保存栏以整个页面设置区为范围。Chrome 隔离 1280×600、375×800 模拟，修前关于页仅底部可见，修后五页首屏及关于顶部、中部、底部按钮均命中，切页保留草稿、提交刷新回显通过。目视关于双端顶部及中部四图，桌面靠右，手机通栏，状态可见，无横向溢出。未用真机。

[PR #138](https://github.com/itfetter/itfetter-blog/pull/138) 已上线 a8b0d3e08d975dad34985917f72703f4f82bc3b0。[PR 验证](https://github.com/itfetter/itfetter-blog/actions/runs/52495605189)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52495749149)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52495748988)通过。容器健康，首页后台入口可达，线上 styles.css 两条吸附规则已核对，未写生产设置，待用户验收。
