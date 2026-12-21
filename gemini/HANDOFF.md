# 首页动态场景交接（Canvas 生态场景引擎）

## 改动背景
旧版（`gemini` 分支上一提交 `29fe1b2`）采用整张插画统一缩放（`scene-camera`）加局部椭圆位移补丁（`scene-swell`）与线性 CSS `<i>` 粒子，视觉上偏僵硬。本次改为零依赖 HTML5 Canvas 实时场景渲染引擎，让整幅海景（海浪、反光、云雾、星光、极光、飞鸟、烟囱炊烟、灯塔与小屋呼吸光、四季粒子）协同运动，同时保持底图与排版文字完全稳定不抖动。

## 修改文件
- `lighthouse.js`
  - 保留 `lighthouseAt(now, choice)` 和 `paintLighthouse(hero, choice, now = new Date())` 函数签名及 `data-season` / `data-period` / `data-motion` / `--coast` 逻辑。
  - 新增 `sceneImages` 图片缓存与按元素隔离的 `LighthouseScene`（`WeakMap`），内部创建 `<canvas class="scene-canvas" aria-hidden="true">`。
  - 通过 `ResizeObserver`、`IntersectionObserver`、`visibilitychange` 与 `prefers-reduced-motion: reduce` 控制启停，在离屏、后台标签、关闭动效或系统减少动态效果时零开销暂停；节点卸载时自动清理监听。
  - 精确对齐背景图投影（`getSceneBox()`）：桌面端与后台预览按 `100% × 100%` 映射，移动端 `.hero`（`<= 760px`）按 `max(100%, 560px) × 100%` 右对齐映射。
  - 分层动态效果：
    - **实时波纹海面**：裁剪海面区域并在帆船吃水线处避让，按透视曲线 `Math.pow(p, 1.5)` 分片叠加多频正弦位移，地平线无缝衔接、帆船与礁石清晰无重影。
    - **水面光斑与拍岸浪纹**：根据季节与昼夜配色在太阳/月亮倒影带异步闪烁，礁石边缘轻拍浪花。
    - **天空氛围**：5 团低对比飘动薄云；白天 3 只轻柔扇翼的远景海鸥；夜晚 24 颗异步闪烁繁星（4 颗带星芒）及约 14.5s 一次的微弱流星；冬季夜晚叠加轻柔呼吸的极光带。
    - **建筑细节**：小屋烟囱口（`0.884, 0.398`）持续升起随风摇曳并消散的炊烟；夜间灯塔灯室与小屋暖窗呼吸光晕。
    - **四季多层深度粒子**：春季 40 片带翻转感的樱花瓣、秋季 36 片红/橙/金飘落枫叶、冬季 56 片景深雪花与低空海雾、夏夜 24 只在绣球花丛上方游曳呼吸的萤火虫、夏日 20 颗柔和日光微尘。
- `styles.css`
  - 移除僵硬的 `scene-camera`、`scene-swell`、`coast-ripples`、`.scene-water`、`.scene-atmosphere`、`scene-mist`、`scene-drift` 等旧样式。
  - 新增 `.hero-motion .scene-canvas` 布局与渐变遮罩（桌面 `.hero`、`.settings-preview` 及移动端各自与 `::before` 严格对齐）。
  - 夜间扫光 `::after` 保留 `animation: lighthouse-sweep`（兼容 CI 断言），改为柔和无硬边的 `conic-gradient` + 径向 `mask-image`，周期 11s（`6deg` ↔ `-18deg`）。
  - 保持 `@media(prefers-reduced-motion:reduce)` 隐藏 `.hero-motion`。
- `.harness/tasks/lighthouse-motion.md`
  - 更新顶部摘要指向新版 Canvas 动效与本交接文件。
- `gemini/HANDOFF.md`
  - 新增/更新本交接文档。

## CI 与已有接口兼容性
已保留 `.github/tests/blog_browser.cjs` 依赖的全部断言契约：
- `.settings-preview::before` 的 `backgroundImage` 仍指向 `coast-${season}.jpg`（1536px 原图）。
- `motion=off` 时 `.settings-preview .hero-motion::after` 的 `animationName === 'none'`，同时画布隐藏并停帧。
- `motion=on` 且 `period=night` 时 `.settings-preview .hero-motion::after` 的 `animationName === 'lighthouse-sweep'`。

## 本机验证结果（Chrome 无头 + Node 静态夹具）
- **语法检查**：`node --check lighthouse.js`、`admin.js`、`markdown.js` 及 `index.html` 内联脚本全部通过。
- **动态帧验证**：桌面端（`1280×900`）画布尺寸 `1265×366`，间隔 `1200ms` 两次 `canvas.toDataURL()` 不同，确认真实持续渲染。
- **溢出与控制台**：桌面 `1280×900`、手机 `375×800` 及后台手机端预览均无横向溢出；控制台零报错/零异常。
- **减少动态效果**：模拟 `prefers-reduced-motion: reduce` 时 `.hero-motion` 的 `display` 为 `none`。
- **后台开关断言**：`motion=off` 时 `::after` 为 `none`、`canvas` 隐藏；`motion=on` + `winter` + `night` 时 `::before` 包含 `coast-winter.jpg`、`::after` 为 `lighthouse-sweep`、`canvas` 可见。
- **双端目视检查**（已逐张查看截图，并完成一轮视觉迭代）：
  - 首轮发现夜间 CSS 扫光因 `clip-path` 存在较硬光束边、秋日海鸥色偏与地平线轻微接缝，已改用 `conic-gradient` 羽化、统一远景白鸥、将海面透视改为 `Math.pow(p, 1.5)` 并微调春秋冬季粒子密度与色彩。
  - 二轮复拍并查看桌面端（夏昼、夏夜萤火虫、冬夜极光飘雪、春昼樱花、秋昼落叶、后台冬夜预览）及移动端（夏昼、冬夜、后台冬夜预览）共 8 张关键截图：光束过渡柔和无硬边、炊烟与灯室中心精确对齐、帆船无重影、文字对比度良好、无截断或溢出。

## 未验证项与 Codex 接手建议
- 本机环境未安装 Python（仅 Windows 应用商店别名）且 `PATH` 中无 `git`，因此本次通过 Node 静态夹具模拟 `/admin` 预览与只读数据接口完成浏览器验证，并通过 GitHub API 提交至 `gemini` 分支；**未在本机实测 `server.py` 持久化保存与生产容器**。
- 建议 Codex 接手后：
  1. 在 `gemini` 分支发起 PR 或本地合并前，运行 GitHub Actions `Verify blog`（覆盖 `blog_http.py` 与完整 `blog_browser.cjs` 含设置保存/读回）。
  2. 重点肉眼观察真实浏览器中的连续动态观感（海面波动速度、夜间 11s 扫光与灯室脉动节奏、四季切换瞬间的过渡），以及移动真机性能与耗电表现。
  3. 确认无误后再合并至 `main` 并按需触发镜像发布部署。
