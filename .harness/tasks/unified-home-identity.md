# 首页统一站点资料

Codex 已上线。移除基本信息，保留旧 #settings、#banners。首页通过 /admin/content 的 settings.title、author、description 保存，旧横幅自定义文案优先回显。验收双端切页、保存刷新、预览、网页摘要、页脚与标签页，同步时保留图片、侧栏和其他页面。

Node 语法通过。隔离 Chrome 1280×900、375×900 模拟，目视两端后台首页设置与前台首页共四图，预览同步、无横向溢出。首次仅改 hash 未触发加载，改为直接打开旧链接并验证侧栏进入，通过。双端注入旧自定义横幅和不同站点资料，优先显示旧横幅；必填校验切回首页、单独编辑文章横幅、保存刷新、首页标题、标签页、页脚、meta 摘要通过。未用真机。

[PR #130](https://github.com/itfetter/itfetter-blog/pull/130) 合入并上线 962eecc61db10d5326db37cf65950d46b381ed73。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/52443164664)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52443265489)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52443265534)通过。生产健康，首页、后台入口可达，index.html、admin.js 与 styles.css 摘要一致。未登录生产后台改数据，用户验收待定。
