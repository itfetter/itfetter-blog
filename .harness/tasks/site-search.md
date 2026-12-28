# 站内搜索

已上线 · [637c601](https://github.com/itfetter/itfetter-blog/commit/637c601b7a11d89efbf705430a667df7a9bd6174)

## 范围与约定

按需加载搜索，复用公开内容。修复构建漏带脚本、摘要夹带图片路径。

涉及 `search.js`。

## 当时的验证与发布

搜索与摘要双端验收、生产文件已核对。Chrome 1280 和 375 触屏模拟均实测卡巴启动盘、kabasiji、代理配置教程、proxifer、markdwn，检查首屏无搜索脚本、筛选、清空、打开及历史复用删除，逐张查看结果、空状态及历史截图。未用真机。线上 Chrome 桌面 1280 与手机模拟 375 复验搜索、筛选及历史。

[搜索 PR #102](https://github.com/itfetter/itfetter-blog/pull/102) · [首次构建失败](https://github.com/itfetter/itfetter-blog/actions/runs/51628857638) · [修复 PR #103](https://github.com/itfetter/itfetter-blog/pull/103) · [修复主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51629211434) · [镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51629211450) · [摘要修正 #104](https://github.com/itfetter/itfetter-blog/pull/104) · [主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51630046002) · [构建](https://github.com/itfetter/itfetter-blog/actions/runs/51630046039)

[交接原文与验收边界](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L75-L77)

首次镜像构建未包含 search.js。PR #103 补齐打包白名单，PR #104 处理搜索片段中的图片路径和格式标记。

## 接手提示

新增资源同步检查服务路由、Dockerfile 和 .dockerignore。首字母见[后续任务](search-initials.md)。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
