# 分类管理批量移动

Codex 已合并。[PR #146](https://github.com/itfetter/itfetter-blog/pull/146) 已合并 7be48fa。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/53291182125)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/53291281036)、[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/53291280998)通过，覆盖隔离 HTTP 批量迁移、无效请求不写入、草稿隔离和浏览器搜索、取消、提交。已部署 7be48fa83fc93c3e2beb1ccbf561cb72b204d2d5，镜像 sha256:f397ab4076518f5a4e576116f09b49531ae74455f5a730d5697dddef167b5ba2。保留旧配置，容器健康，首页及后台入口可达，公网 styles.css 和容器 admin.js、styles.css、content_store.py 校验值一致。未写生产内容，实际移动已在隔离环境验证，待用户验收。文章、笔记按来源分类搜索、多选、全选结果并移动。POST /admin/content 使用 collection=categories、action=move、group/key/target/ids，整批校验后只修改来源分类匹配的版本。验收双端筛选、取消、保存、数量持久化、无效请求不部分写入，保留发布状态和独立草稿。

本地隔离 Chrome 1280×780、375×780 手机模拟，逐张查看文章、笔记分类列表和弹窗，操作空搜索、匹配全选、切换关键词、取消、移动两项和数量更新，未见横溢或遮挡。修复切换分组残留成功提示后复查通过。未用真机。HTTP 套件本机缺 Pillow，交 CI。后续经用户授权部署，未回滚。
