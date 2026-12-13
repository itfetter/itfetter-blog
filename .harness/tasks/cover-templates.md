# 文章封面模板升级

2026-12-13 · Codex · 后台封面设计新增 8 套插画、3 种版式、6 套配色。cover.js 负责推荐、断行和绘图，DeepSeek 返回 layout，旧结果默认 split。手动调整不发请求。

- Chrome 1280×920 浅色、375×820 深色看图检查预览、手调、超长标题和应用缩略图。检查 24 组选图与排版样例，修复中英文空格丢失、常用词跨行，复查通过。非真机，未遍历全部配色组合。
- [PR #35](https://github.com/itfetter/itfetter-blog/pull/35) 的 [验证](https://github.com/itfetter/itfetter-blog/actions/runs/49068530365)、[主分支](https://github.com/itfetter/itfetter-blog/actions/runs/49068573074)、[镜像](https://github.com/itfetter/itfetter-blog/actions/runs/49068573127) 均通过。隔离环境验证手动切换、PNG 应用、无密钥提示和模型返回样例。未发起新的付费请求。
- 3f5d3c9 容器健康，核对脚本、样式、主密钥配置和读取，新脚本未登录返回 401。未改线上文章，本地程序与测试哈希一致。已完成。
