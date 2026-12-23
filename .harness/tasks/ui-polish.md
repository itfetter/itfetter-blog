# 全站界面优化

## 2026-12-23 正文居中

`cd20257` 已上线。桌面文章按正文中心定位，目录在右侧至少留 184px，空间不足时调整左边距，返回按钮对齐正文。隔离浏览器验证 1440、1254、1024、881、375px 无横向溢出。1254px 窗口正文 728px 居中，手机沿用折叠目录。

## 原界面调整

Codex · [PR #12](https://github.com/itfetter/itfetter-blog/pull/12)

- 首页介绍按有无配图卡调整宽度，桌面导航下划线标记当前页，列表统计分层。调整长文行距、笔记折叠提示、主题筛选与项目入口对齐。
- 登录、后台导航图标、概览数字和内容列表焦点反馈。保留笔记发布操作及原有接口。
- [首轮 CI](https://github.com/itfetter/itfetter-blog/actions/runs/48989664970) 通过。本机 Chrome 静态样稿检查首页、归档、笔记、项目与深色模式，未使用生产数据写入。另检查文章正文和目录。未做真机软键盘、生产登录后人工视觉检查。
- [第二轮 Chrome、语法与 HTTP 回归](https://github.com/itfetter/itfetter-blog/actions/runs/48989953582)、[主分支](https://github.com/itfetter/itfetter-blog/actions/runs/48990017323)、[镜像发布](https://github.com/itfetter/itfetter-blog/actions/runs/48990017321) 通过。
- 2026-12-12 上线 8ba5b99，镜像摘要匹配，容器 healthy，首页和公开数据可读，未登录管理数据返回 401，公网样式表 200 且含新版主页和笔记规则。后续按真实使用反馈调整。
