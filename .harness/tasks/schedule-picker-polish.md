# 优化日期时间选择器

调整文章和笔记共用的日期时间选择器，统一日期和时间选中态，标记当天，突出完成操作。点框外关闭并保留已选值，Esc 关闭并回到时间按钮。定时发布继续通过现有提交按钮执行。

- Chrome Headless 在 1280×900 浅色和 375×820 深色下各实际点击文章、笔记入口，检查框外关闭、重开后保留时间、Esc 复位与无横向溢出。逐张目视检查四张截图。
- [PR #64 的验证](https://github.com/itfetter/itfetter-blog/actions/runs/50240027716)、[主分支验证](https://github.com/itfetter/itfetter-blog/actions/runs/50240145272)和[镜像构建及冒烟检查](https://github.com/itfetter/itfetter-blog/actions/runs/50240145340)通过。浏览器回归验证了文章、笔记点击外部关闭和重新打开保留时间。
- 已上线 `cbfcc22`，镜像摘要 `sha256:7797c74703aaa82fffc8bd874b00d31c3a81035d1261e9b983bbf534cd3be3a0`。容器健康，生产后台脚本和样式摘要与验证版本一致。公网后台登录页返回 200，未登录请求后台脚本返回 401。交互在隔离环境下验证，未在生产提交排期或使用手机实机。
