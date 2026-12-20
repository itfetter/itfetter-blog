# 首页灯塔动效

后续调整将亮度变化改为夜间光束沿灯塔附近缓慢转动，海面叠加横向移动的细纹。图层由 CSS 绘制，使用原来的插画。Chrome 1280×900 和 375×800 检查光束角度、波纹位移、截图和减少动态效果。

扫光版 `9b6e0cf` 已上线，镜像摘要 `sha256:1a4d78c281536899867c1d8128f2f44a63652e721d7df483ed1afdcf1c2f47b6`。运行容器健康，Compose 配置与运行镜像一致。公网 Chrome 两个视口复测通过。[PR 验证](https://github.com/itfetter/itfetter-blog/actions/runs/50643347223) · [主分支验证](https://github.com/itfetter/itfetter-blog/actions/runs/50643420594) · [镜像](https://github.com/itfetter/itfetter-blog/actions/runs/50643420622)

首页用 CSS 调整海面流光和夜景暖光的透明度。四季插画与昼夜切换沿用现有资源，系统开启减少动态效果时隐藏光效。

- 已在 Chrome 的 1280×900 和 375×800 视口验证光效和减少动态效果设置，并目视检查夜景。
- [PR #68 验证](https://github.com/itfetter/itfetter-blog/actions/runs/50640750670)、[主分支验证](https://github.com/itfetter/itfetter-blog/actions/runs/50640824502)和[镜像构建及冒烟检查](https://github.com/itfetter/itfetter-blog/actions/runs/50640824498)均通过。
- 已上线 `06b47a3`，镜像摘要 `sha256:105223cd1f40b51bff58cf85790e5243606198544ebf730fd7149c4e3f6b29bd`。生产容器健康。公网两个 Chrome 视口均验证了光效变化、减少动态效果设置及两个首页按钮的跳转。
