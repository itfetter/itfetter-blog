# 首页灯塔动效

## 四季固定底图与独立动效

`b75260e` 已部署，Compose 与健康容器均使用 `sha256:6eb4c9d616e4878ae41274063a1446bb92d58d44455ac9d85d4ebcca126461a8`。[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/50952347408) · [镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/50952347390)

V4 的视差移动整幅插画，前景风动范围又覆盖了雪路和围栏。现将道路、建筑和树木留在静态底图。四季沿用原图，切换场景时生成透明纹理，由 CSS 移动独立图层。冬日静雪、冬夜灯火，春季花瓣、夏日波光与夏夜萤火、秋季落叶。四季夜晚都有扫光和星光。后台与首页共用实现，保留自动切换、动效开关及系统减少动态效果。

Chrome 1280×850 和 375×850 手机模拟视口检查本地首页、后台预览和开关。上线后在公网首页临时切换四季昼夜，核对底图位置、动画进度和横向溢出，目视检查四季白天和冬季夜景截图。CI 覆盖后台固定底图、开关保存和读回。

生产后台补验使用已登录的 Chrome 标签页。桌面 1263×694 检查冬季昼夜，375×800 检查冬夜、夏夜和关闭再开启动效，320×800 检查春景，390×462 检查秋季设置和键盘滚动。各视口无横向溢出。已恢复原视口和自动选项，未保存生产设置。手机为浏览器视口模拟，未测真机触控。

## 历史版本

V4 已从 `gemini` 的 `0f034a0` 合入 `main` 并部署 `d43fbfc`。Compose 和健康容器使用 `sha256:a787148b842e5c9f7d65afa926865d51946446f485ba2cf482e70e73984babbc`。[分支验证](https://github.com/itfetter/itfetter-blog/actions/runs/50764689854) · [主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/50766234507) · [镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/50766234689)

Chrome 1280×900 与手机模拟 375×800 双端目视检查本地首页和后台冬夜预览，画布持续更新，关闭动效后画布隐藏。上线后在同样视口复查公网首页，确认 V4 的 `data-canvas-ready` 标记、连续帧变化和白天雪景布局，无横向溢出。生产后台未单独复测。

Canvas 场景动效 `05d7877` 已部署。Compose 与运行容器均使用 `sha256:e4162759d56d5c309b6f2efe438674f73f3cbb2e0e1ef54fcf7401e46e4c47cc`，容器健康。公网 Chrome 在 1280×900 和 375×800（DPR 2，模拟手机）检查了首页冬季白天场景，画布连续更新，目视核对雪景、海面和排版，页面无横向溢出。使用 Chrome 插件在已登录的生产后台标签页复核冬季夜景。桌面宽 1263px、手机模拟 375×800 均有 Canvas、帧画面持续变化，无横向溢出；手机关闭场景动效后预览切为关闭。已恢复原配置和视口，未保存生产设置。合并前的双端后台夹具验证见 [PR #73](https://github.com/itfetter/itfetter-blog/pull/73)。[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/50723723158) · [镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/50723723265)

`gemini` 分支已按用户确认实装 **V4 全景融合** Canvas 生态场景引擎（在保留原四季底图基础上叠加树冠/花草风动、多层折射海浪、轻柔 2.5D 鼠标/呼吸视差、白天丁达尔光束、夜间 3D 菲涅尔旋转双光束与柔焦镜头耀斑、四季 Bokeh 景深粒子），消除渐隐区重影并保留全部 CI 断言契约。变更与双端验收见 [交接文件](../../gemini/HANDOFF.md)。

四季场景动效 `6aa2090` 已上线，生产镜像 `sha256:c1d267eda95ac58557a7c43507e979f5673e3494a164b28726df7fdb23dac335`，容器健康。公网 Chrome 1280×900 和 375×800 复测冬季粒子、扫光、波纹和减少动态效果。本地两种视口检查后台预览和开关。 [主线 CI](https://github.com/itfetter/itfetter-blog/actions/runs/50707721419)

场景动效扩展到四季环境。冬季飘雪、春季花瓣、秋季落叶，四季保留缓慢流动的薄雾与水面反光；夜间保留扫光。首页和后台共用图层，后台开关改称「场景动效」，沿用已有开关值。使用现有插画，粒子和光效由 CSS 绘制。

`de17d86` 已上线。镜像摘要 `sha256:284f967e7f8bcdc0d00003e5f480bdea50c8b43ba7795d08044f963901253b11`，生产容器健康，Compose 记录一致。公网 Chrome 桌面与手机复测了新版冬季图、9 秒扫光、波纹和减少动态效果。后台开关与预览在本地两个视口验证，CI 验证了保存和读回。[PR](https://github.com/itfetter/itfetter-blog/pull/72) · [CI](https://github.com/itfetter/itfetter-blog/actions/runs/50645911160)

新版四季插画移除夜景里的固定光束。CSS 扫光单程约 9 秒，水面纹理横向及纵向移动。站点设置的「首页介绍」新增「灯塔动效」，可即时预览，保存后应用到首页。系统减少动态效果优先。

本地 Chrome 1280×900 和 375×800 均检查首页与后台夜景截图、扫光和波纹位移、后台开关、首页减少动态效果及页面宽度。四季图和备用图保持 1536×1024，JPEG 均比原文件小。后台本地预览使用只读夹具，持久化由 CI 检查。

后续调整将亮度变化改为夜间光束沿灯塔附近缓慢转动，海面叠加横向移动的细纹。图层由 CSS 绘制，使用原来的插画。Chrome 1280×900 和 375×800 检查光束角度、波纹位移、截图和减少动态效果。

扫光版 `9b6e0cf` 已上线，镜像摘要 `sha256:1a4d78c281536899867c1d8128f2f44a63652e721d7df483ed1afdcf1c2f47b6`。运行容器健康，Compose 配置与运行镜像一致。公网 Chrome 两个视口复测通过。[PR 验证](https://github.com/itfetter/itfetter-blog/actions/runs/50643347223) · [主分支验证](https://github.com/itfetter/itfetter-blog/actions/runs/50643420594) · [镜像](https://github.com/itfetter/itfetter-blog/actions/runs/50643420622)

首页用 CSS 调整海面流光和夜景暖光的透明度。四季插画与昼夜切换沿用现有资源，系统开启减少动态效果时隐藏光效。

- 已在 Chrome 的 1280×900 和 375×800 视口验证光效和减少动态效果设置，并目视检查夜景。
- [PR #68 验证](https://github.com/itfetter/itfetter-blog/actions/runs/50640750670)、[主分支验证](https://github.com/itfetter/itfetter-blog/actions/runs/50640824502)和[镜像构建及冒烟检查](https://github.com/itfetter/itfetter-blog/actions/runs/50640824498)均通过。
- 已上线 `06b47a3`，镜像摘要 `sha256:105223cd1f40b51bff58cf85790e5243606198544ebf730fd7149c4e3f6b29bd`。生产容器健康。公网两个 Chrome 视口均验证了光效变化、减少动态效果设置及两个首页按钮的跳转。
