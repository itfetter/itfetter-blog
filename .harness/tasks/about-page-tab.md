# 关于移入页面设置

Codex 已上线。站点设置三个主菜单，页面设置五页。保留 #about、collection=about、独立保存、预览及旧数据。验收双端五页导航、未保存提示、预览和刷新。

Node 语法通过。隔离 Chrome 1280×900、375×900 模拟，逐张查看首页、关于及保存后预览六图，导航同排、选中正确，无横向溢出。五页切换、双向取消离开、确认放弃、标题实时预览、独立保存及 #about 刷新后表单值比对、直接返回项目均通过。未用真机。

[PR #131](https://github.com/itfetter/itfetter-blog/pull/131) 已上线 a6aae5813a702d935fc4848d3f8d292de8377175。[PR](https://github.com/itfetter/itfetter-blog/actions/runs/52444504039)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52444607132)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52444607203)通过。部署命令中断后复核生产版本已生效，容器健康，首页和后台入口可达，脚本样式摘要一致。未在生产改数据，待用户验收。
