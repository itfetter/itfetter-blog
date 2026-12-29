# 五页横幅动效模式

Codex 已上线。首页 settings.motion、其他 banners[page].motion 支持 auto/always/off，旧 on 按 auto。验收五页预览、保存、公开页面与减少动态效果的组合，桌面手机截图。

隔离 Chrome 1280×900、375×900 模拟，五页三模式、减少动态效果和正常偏好，检查预览及保存后公开页动画运行状态，全部通过。目视两端首页、文章、关于后台与关于前台截图，无截断。Node 语法和 HTTP 通过，覆盖旧 on、三模式及非法值。未用真机。

[PR #127](https://github.com/itfetter/itfetter-blog/pull/127) 合入并上线 5dc5a273856a1f0fc9f602f7bdce55fe2230f91a。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/52428754219)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52428861498)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52428861528)通过。生产健康，首页、后台入口可达，五文件摘要一致。未登录生产后台或更改开关，用户验收待定。
