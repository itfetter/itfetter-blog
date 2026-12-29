# 关于小屋八景

Codex 已上线。沿用 season / period，四季各昼夜两图，保留上传优先和跟随首页。验收双端前台及预览、CI、上线。

隔离 Chrome 1280×900 和 375×900 手机模拟，切换后台八景并解码、统一保存、前台八景解码通过。初次脚本未保存即跳转导致页面未就绪，调整后通过。目视双端后台冬日、前台冬日秋夜，修正手机状态遮月和资料卡挡窗，复查月亮、窗灯可见，无横向溢出。未用真机。

[PR #136](https://github.com/itfetter/itfetter-blog/pull/136) 已上线 450fb5c69b8c31ac9c59774bf89265cf4e6b67ae。[PR 验证](https://github.com/itfetter/itfetter-blog/actions/runs/52471529181)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52471649554)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52471649550)通过。容器健康，首页后台入口可达，线上 CSS 八条规则、八张图均 200 且大小匹配。未改生产设置，待用户验收。
