# 横幅降级与前端异常

已上线 · [8bbcd2c](https://github.com/itfetter/itfetter-blog/commit/8bbcd2ccb8614a85a0cc5a07e4f7830916a89f0d)

## 范围与约定

横幅脚本缺失时仍显示静态首页。资源与脚本异常仅记录允许的文件名及可用行列。

涉及 `admin.js`、`diagnostics.js`、`diagnostics.py`、`index.html`。

## 当时的验证与发布

公网双端正常与脚本失败均通过，详见交接。公网 Chrome 1280、375 模拟逐张目视正常冬夜和拦截脚本后的静态海岸、文章列表，实点归档成功。仅测试浏览器拦截异常上报，日志详情在隔离环境验证，未登录生产后台。本地隔离 Chrome 1280 和 375 手机模拟逐张检查正常和降级首页、后台日志详情。未用真机。

[验证](https://github.com/itfetter/itfetter-blog/actions/runs/52096178559) · [镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/52096178535)

[交接原文与验收边界](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L35-L41)

## 接手提示

旧记录无法补列号。可复现的缺脚本路径不能证明历史爬虫报错的根因。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
