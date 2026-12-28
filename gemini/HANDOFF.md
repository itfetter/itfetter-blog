# 「关于」页面升级交接（风格 1 · 空间交互 Bento）

## 基线与分支
- 基于最新 `main` 主线提交 `c25625c8ec5e2fdd5612aae41da6a99083d0242c` 拉出干净分支 **`gemini-about-bento`**。
- 沿用白/灰/墨/蓝主题规范与原有 `assets/sections.webp` 星空小屋底图；零外部 CDN、零新增构建依赖、零新增 JS 文件（无 Dockerfile 或静态部署清单变更）。

## 改动背景
原 `#about` 页面信息较单薄且重复了顶部导航/首页推荐。经过多轮原型对比与参考实测（`antfu.me`、`paco.me`、`tw93.fun`、`diygod.cc`），用户最终拍板 **风格 1 · 空间交互 Bento**，并将原示意热力图替换为读取真实文章/笔记发布日期的 36 周活跃矩阵。

## 修改文件
- `index.html`
  - 新增 `unmountAbout` 清理句柄，切换离开 `#about` 时自动释放时钟定时器、物理沙盒 `requestAnimationFrame` 与 `resize` 监听。
  - 重构 `about()` 与新增 `mountAboutBento()`：
    - **3D 倾斜封面卡（8 列）**：保留 `<header class="section-scene page-intro" data-section="about">` 与 `${bannerCopy('about')}`（确保 `#main h1` 与 `::after` 背景图解码断言完整），叠加指针 3D 倾角、玻璃反光层、在线状态胶囊与毛玻璃操作栏（`GitHub` / `复制本站链接`）。
    - **实时模拟 + 数字时钟（4 列）**：SVG 指针表盘、`HH:MM:SS` 数字时钟、日期、昼夜标签与今日进度条。
    - **工具栈物理沙盒（5 列）**：纯原生 Canvas 重力碰撞胶囊（`Codex` / `Gemini` / `Python` / `Docker` / `GitHub` / `HTML/JS` / `SQLite` / `Proxifier`），支持鼠标/触屏拖拽投掷与「摇一摇」脉冲；兼容 `prefers-reduced-motion: reduce` 自动切换静态整洁排版。
    - **交互终端（7 列）**：带快捷命令按钮（`whoami` / `now` / `stack` / `site` / `contact` / `clear`）与真实 `<input>` 命令输入，动态读取 `settings.author`、`settings.github`、`posts.length`、`notes.length`、`projects.length`。
    - **真实活跃矩阵（8 列）**：按 `blogContent` 中真实 `posts` / `notes` 的 `date` 字段点亮近 36 周格子，悬停显示实际日期与标题，零假数据；下方完整保留后台 `settings.about` 自定义文案。
    - **联系卡片（4 列）**：`GitHub`、`Issues 纠错` 与 `复制本站链接`（无占位邮箱文案）。
- `styles.css`
  - 文末新增作用域隔离的 `.about-bento-*` 样式（鼠标跟随聚光灯高光 `--mx`/`--my`、浅色与深色模式对比度变量、`.section-scene.about-hero-card` 规则、`<= 820px` 单列响应式重排及 `prefers-reduced-motion: reduce` 降级）。
- `gemini/HANDOFF.md`
  - 更新为本次 `#about` 空间交互 Bento 交接记录。

## CI 与已有契约兼容性
- `#main h1` 存在且 `.section-scene[data-section="about"][data-season][data-period]` 正常挂载。
- `getComputedStyle(banner, '::after').backgroundImage` 解码正常（`assets/sections.webp`，`naturalWidth: 1024`）。
- 手机 `375×800` 下 `[innerWidth, document.documentElement.scrollWidth]` 严格等于 `[375, 375]`（无横向溢出）。
- `admin.js`、`markdown.js` 与 `index.html` 内联 `<script>` 全部通过 `node --check` / `new vm.Script()` 语法检查。

## 本机验证结果（Chrome 无头 + 本地只读 HTTP 服务）
- **脚本与断言**：
  - `INDEX_SCRIPTS_OK`、`node --check admin.js`、`node --check markdown.js` 全部通过。
  - `CI_CONTRACT`: `ok: true, h1: true, naturalWidth: 1024, season: "winter", period: "day"`。
  - `CLI_SITE_TEST`: `true`（点击 `site` 命令返回真实文章/笔记/项目计数）。
  - `NAV_ROUNDTRIP`: `true`（`#about` → `#home` → `#about` 往返无报错）。
  - `CONSOLE_ERRORS`: `[]`。
  - 视口宽度：`1280×900` 桌面端与 `375×800` 手机端均无横向溢出。
- **双端目视检查**（共复查浅色/深色桌面与手机 4 张截图）：
  - 发现并优化了 `Activity Pulse` SVG 在桌面 8 列卡片右侧留白过多的问题（由 24 周扩展为 36 周并铺满卡片宽度），二轮复查桌面与手机均对称清晰、无裁切与重叠。
  - 验证用临时目录 `gemini/_tmp/` 已彻底删除，未向 C 盘写入任何文件。

## 待接手与下一步
- 本分支为新建独立分支 **`gemini-about-bento`**，未合并至 `main`、未执行生产部署。
- 因 `.github/workflows/verify-blog.yml` 仅对 `main`、`gemini` push 和 PR 触发，建议 Codex 接手时创建 PR 至 `main` 自动跑完完整 GitHub Actions（`blog_http.py` + `blog_browser.cjs`），并在真机触屏上确认物理沙盒拖拽手感与帧率表现后合入上线。
- 如后续希望在「联系卡片」加入真实邮箱，只需在配置或模板中替换一处链接/按钮即可。
