# 首页动态场景交接（V4 全景融合 Canvas 生态引擎）

## 改动背景
在初版 Canvas 引擎基础上，提供了 4 版内嵌实时预览（V1 流体风动 / V2 2.5D 视差 / V3 电影体积光 / V4 全景融合），用户确认选用 **V4 全景融合**。原 `coast-*.jpg` 四季昼夜底图中的灯塔、小屋、大树、花丛、帆船与礁石 100% 保留，在其上叠加风动、轻柔视差、体积光与景深粒子。

## 修改文件
- `lighthouse.js`
  - 保留 `lighthouseAt(now, choice)`、`paintLighthouse(hero, choice, now = new Date())` 签名与 `data-season` / `data-period` / `data-motion` / `--coast` 行为。
  - **2.5D 轻柔视差与无重影底图**：监听 `hero` 上的被动 `pointermove` / `pointerleave`（卸载时清理），静止 >2.2s 或触屏时自动轻微呼吸；画布内以超采样边距（`pad = max(10, width * 0.014)`）绘制完整半幅底图并标记 `data-canvas-ready="1"`，无缝替代 `::before` 消除渐隐区重影与边缘留白。
  - **有机风动（`drawWindSway`）**：右侧树冠（`0.818..1.0`）、春季悬垂樱枝（`0.56..0.83, 0..0.105`）和前景花草/芦苇（`0.58..1.0, 0.66..1.0`）随阵风波形轻摆，灯塔塔身与小屋保持 100% 稳固。
  - **多层流体海浪与光斑（`drawOcean` / `drawWaterGlints`）**：帆船吃水线处避让，按 `Math.pow(p, 1.45)` 多频正弦波流动，配合水面闪烁光斑与礁石拍岸浪纹。
  - **天空氛围（`drawSky`）**：飘动薄云、白天远景白鸥、夜晚 30 颗闪烁繁星与偶发流星、冬夜呼吸极光。
  - **建筑细节（`drawArchitecture`）**：烟囱口（`0.884, 0.398`）12 团持续上升的炊烟；夜间小屋暖窗呼吸光晕。
  - **电影级体积光（`drawVolumetricLight`）**：白天 4 道从画外渐入的斜射丁达尔光束（无顶部三角尖端）；夜晚 **3D 旋转菲涅尔双光束** + 云层动态受光 + 柔和渐变变形镜头耀斑（无硬线）。
  - **四季景深与前景 Bokeh 粒子（`drawParticles`）**：共 48 颗粒子（含 8 颗近景柔焦光斑），覆盖春樱花瓣、秋红橙金落叶、冬雪与海雾、夏夜萤火虫、夏日微尘，并随视差产生立体位移。
- `styles.css`
  - 新增 `:is(.hero,.settings-preview)[data-motion=on][data-canvas-ready="1"]::before{opacity:0}`，仅在画布首帧绘制完成后隐藏 `::before`，避免渐隐区重影，同时保留 `backgroundImage` 供 CI 断言读取；在 `@media(prefers-reduced-motion:reduce)` 内恢复 `opacity:1` 确保减弱动态时显示静态底图。
  - 夜间 `::after`（`lighthouse-sweep`）调淡为轻柔氛围雾光（`opacity: .12–.20`），避免与 Canvas 3D 菲涅尔光束冲突，同时完整保留 CI 断言契约。
- `.harness/tasks/lighthouse-motion.md` & `gemini/HANDOFF.md`
  - 更新为 V4 实装状态与验收记录。

## CI 与已有接口兼容性
完整保留 `.github/tests/blog_browser.cjs` 断言契约：
- `.settings-preview::before` 的 `backgroundImage` 仍为 `coast-${season}.jpg`（1536px 原图）。
- `motion=off` 时 `::after` 的 `animationName === 'none'`、画布隐藏停帧且底图恢复显示。
- `motion=on` + `period=night` 时 `::after` 的 `animationName === 'lighthouse-sweep'`。

## 本机验证结果（Chrome 无头 + Node 静态夹具）
- **语法检查**：`node --check lighthouse.js`、`admin.js`、`markdown.js` 全部通过。
- **行为断言**：桌面 `1280×900`（`1265×366`）确认 `canvasReady="1"`、`frameDelta=true`、控制台零报错；桌面、手机 `375×800` 及后台手机端预览均无横向溢出；`prefers-reduced-motion: reduce` 隐藏 `.hero-motion` 并保留静态底图；后台开关与 `::before`/`::after` CI 断言全部通过。
- **双轮目视检查**（共查看 9 张截图）：
  - 首轮发现渐隐区 `::before` 与视差画布叠加产生月亮重影、夜间耀斑十字横线偏硬、白天丁达尔光束顶部可见三角尖端。
  - 修复后二轮复查桌面端（夏昼、夏夜、冬夜、春昼、秋昼、后台冬夜预览）及移动端（夏昼、冬夜、后台冬夜预览）：重影完全消除、耀斑柔和自然、光束渐入无尖端、帆船与礁石清晰无重影、文字对比度良好、无溢出。

## 待验证与 Codex 接手建议
- 本次推送 `gemini` 分支会自动触发 GitHub Actions `Verify blog`（覆盖 `blog_http.py` 与完整 `blog_browser.cjs`），运行结果见提交检查页面。
- 建议 Codex 接手确认真机触屏滑动与长时间连续播放的帧率/耗电观感，确认无误后再合并 `main`。
