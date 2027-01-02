# 功能地图

公开页面在 [index.html](index.html)，共享样式在 [styles.css](styles.css)，本地后台在 [server.py](server.py)、[studio.html](studio.html) 和 [admin.js](admin.js)。内容写入 `blog.sqlite3`；首次启动导入旧 `blog-data.json` 或 [content.js](content.js) 样稿。

| 功能 | 源码定位 | 同步检查 |
| --- | --- | --- |
| 文章封面生成 | admin.js openDesigner、cover.js、server.py cover_api | DeepSeek 智能选版与 SVG 自由设计共用密钥，static_svg 校验后画布导出 PNG，取消保留原图，测试见 blog_http.py 与 blog_browser.cjs |
| 首页与主题入口 | `home()`、`listCovers()`、`listImages`、`topics`、`posts`、`notes`、`projects`，样式 `.hero`、`.feature`、`.home-grid` | 最近文章封面进入视口时请求缩略图，主题文章数，窄屏重排 |
| 样稿封面与评论 | `index.html` 的 `sampleCovers`、`cover()`，`assets/`，`server.py` 的静态文件映射，`content.js` 的 `comments` | 首页置顶与正文封面、示例标签、归档计数和楼中回复 |
| 分类管理 | 后台 #categories、admin.js categories/categoryDialog、content_store.py change_category | 分组增改、顶部「批量改分类」统一调用 moveCategoryItems，组内跨分类搜索、保留勾选、仅看已选、批量移动（仅匹配来源分类的版本）、迁移草稿、排序、编辑器快捷新建、前台筛选 |
| 站点标志 | `assets/itfetter-icon.svg`、`index.html`、`server.py`、`styles.css` 的 `.mark` | 前台和后台的标签图标及页眉标志 |
| 路由、导航与标题 | `render()`、`navigateToArticle()`、`hashchange`、`.nav` | 文章返回进入时的页面与筛选、恢复搜索、目录跳转后仍能返回入口、直达链接回退归档 |
| 站点设置 → 页面设置 → 关于 | /admin#about、aboutManager()、collection=settings 可选 aboutPage 一起保存、settings.profile | 小屋按季节和昼夜加载对应的 assets/cottage-{season}-{period}.jpg，自定义图片优先，默认沿用首页 season/period，可单独指定，previewAboutScene 同步未保存的选择。预览复用前台，季节氛围动效与前台同规则，工具与 stack、联系方式与 contact 同源，默认邮箱 itfetterit@gmail.com |
| 关于本站 | `about()`（页首简介）、`settings.about`（后台 Markdown 正文）、`mountAboutBento()`、`.about-bento-grid` | 后台横幅和简介、本地时钟、工具拖动、命令按钮、36 周文章笔记发布记录、联系链接、减少动态效果与页面清理 |
| 归档和筛选 | `archive()`、`row()`、`listImages`、`assets/thumbs/`、`server.py` 的 `serve_image()` | 年份分组、筛选焦点、滚动到封面后才请求缩略图、上传原图及缩略图随发布状态控制访问 |
| 文章阅读 | `article()`、`.article-page`、`#article-return`、`updateProgress()`、`[data-copy]` | 正文与固定返回对齐、桌面固定目录与当前章节、窄屏折叠目录、阅读进度、代码复制和表格横滚 |
| 搜索弹层 | `#search`、`openSearch()`、`openResult()`、按需加载的 `search.js`（分词、标题和分类的全拼/首字母/中文混输、排序、筛选与本地历史） | `/` 或 `Ctrl/Cmd+K`、正文关键词、无结果恢复、方向键、Enter 与 Esc |
| 笔记和项目 | `notesPage()`、`projectsPage()`、`projectCards()`、`styles.css` 的 `.wrap` 与 `.reading`、`admin.js` 的 `openEditor()`、`content_store.py` 的 `update_content()` | 笔记时间轴、图文与代码预览、日期与分类筛选、示例插图和专注阅读、项目详情和已发布文章的关联顺序 |
| 后台登录 | `server.py` 的 `GET /admin`、`POST /admin/login`、`POST /admin/logout` | 未登录、错误密码、有效会话、退出、直接请求模板 |
| 修改后台密码 | 站点设置 → 安全与导出 → 修改登录密码、`POST /admin/password`、数据目录下的 `admin-password.hash` | 校验当前密码和确认值、新密码至少 6 位、旧会话失效、重启后新密码可用 |
| 后台栏目 | `admin.js` 初始化的 `requestedView` 和 `switchView()` | 栏目切换更新地址，刷新与直达恢复栏目，无效片段回到总览 |
| 内容管理 | `admin.js` 的 `contentList()`、`openEditor()`、`confirmAction()`，`/admin/content`、`content_store.py` 的 `update_content()` | 搜索和状态筛选、文章浏览评论点赞数、新建编辑、撤回及删除确认 |
| 文档编辑 | `admin.js` 的 `articleEditor()`、`snapshot()` 和 `stepHistory()`，`markdown.js` 的 `fromDocument()` 与 `clipboardBlocks()` | 连续输入、粘贴、块菜单贴边定位、选区格式工具栏、选区保留、列表项转换、Markdown 往返及撤销重做 |
| 正文图片与封面上传 | `admin.js` 的图片选择与粘贴，`markdown.js` 的图片语法，`index.html` 的 `article()`，`server.py` 的 `/admin/media` 和 `/media/` | 粘贴、上传、草稿重新打开、正文预览图、点击打开原图、发布与撤回后的访问权限 |
| SQLite 存储 | `content_store.py` 的 `initialize_store()`、`read_content()` 和 `save_change()`，Compose 的 `/data` 挂载 | 迁移旧数据、重复启动、内容与图片一起备份 |
| 高亮块与文字配色 | `markdown.js` 的高亮块和行内配色往返、`admin.js` 的选区工具栏、`styles.css` 的高亮块与色板 | 块转换、字体颜色、背景颜色、恢复默认、撤销，编辑、预览和发布一致 |
| 文章表格和封面 | `admin.js` 的尺寸网格和行列操作，`markdown.js` 的表格读写与 `coverImage()`，`content_store.py` 的旧样稿兼容 | 网格选行列数、表格边缘圆点就地插入和删除、撤销、Tab 换格、前台对照、封面与替代文字、窄屏表格独立滚动 |
| 文章、笔记发布与草稿 | `admin.js` 的 `contentList()`、`openEditor()`、`saveBar()` 和 `save()`，`content_store.py` 的 `update_content()`、`public_script()` | 首次保存草稿成功后启动自动保存，同一操作栏反馈自动保存、草稿和发布结果，发布与撤回确认，保存后保留正文及编辑模式，草稿与已发布版本隔离 |
| 笔记发布与草稿 | `admin.js` 的 `openEditor()`、`saveEditor()` 和 `updateEditor()`，`content_store.py` 的 `update_content()` | 发布状态只读，保存草稿后前台不可见，发布与撤回需确认，定时发布显示待发布 |
| 计划发布时间 | `admin.js` 的 `openEditor()`、`styles.css` 的 `.schedule-picker` | 选择时间后底部显示「定时发布」，清除则恢复「立即发布」。择时本身不提交，点框外保留选择，Esc 返回触发按钮 |
| 文章评论 | `index.html` 的 `row()`、`article()`、`mountComments()`，`server.py` 的 `/api/comments`，`content_store.py` 的评论读写和 `public_script()`，`styles.css` 的讨论区样式 | 评论及回复计数、目录跳转、留言和回复、刷新后保留、无评论和接口不可用提示、仅开放已发布文章 |
| 浏览量与点赞 | `index.html` 的 `mountEngagement()`，`server.py` 的 `POST /api/post-stats?post=文章ID`，`content_store.py` 的 `store_engagement()` 和 `read_content()` | 当日按匿名浏览器标识去重、点赞和取消、各页面的计数同步、仅开放已发布文章 |
| 请求日志 | diagnostics.js、diagnostics.py、server.py、admin.js | 脚本及样式表失败、脱敏错误消息与调用行列，后台 → 系统日志，警告或错误触发红点，成功读取后清除，按异常筛选、核对 X-Request-ID、clickId、来源 IP、UA、认证原因和镜像提交 |
| 文章、笔记、项目横幅 | lighthouse.js、styles.css、server.py | 前台与后台预览按 assets/{archive、notes 或 projects}-{season}-{period}.jpg 加载单张图，上传优先。 |
| 多级列表 | markdown.js listBlocks、readList、listContent、listHtml，admin.js changeListDepth | 粘贴时按列表项正文匹配纯文本序号，识别 decimal 和 data-list，保留富文本层级与格式，四空格保存子级，Tab / Shift+Tab 调整层级，共用编辑、预览和发布渲染。 |
| 页面设置实时预览 | admin.js devicePreview / bindPreviewSize、index.html previewPage | 桌面 1140、手机 375，共用宽度选择。四页共用前台预览框，关于页保留独立框。宽度不随设置提交。 |
| 首页资料 | `admin.js`、`index.html` | #settings 与 #banners 均打开页面设置首页。旧横幅文案优先，保存后使用 settings.title、author、description，首页标题、页脚和网页摘要同步。 |
| 页面设置 | `lighthouse.js`、`admin.js`、`content_store.py`、`index.html`、`styles.css` | /admin#banners 管理首页、文章、笔记和项目，/admin#about 保存 banner 到 settings.banners.about、图片公开权限、默认图和首页季节昼夜动效、子页 season/period 缺省 inherit，auto 按本地时间，也可分别指定。子页动效可选 inherit 跟随首页，缺省仍关闭。动效预览与前台统一 auto 跟随系统、always 始终播放、off 关闭，旧 on 按 auto |
| 站点设置 | `admin.js` 的 `settingsPages`、`settingsForm()`、`designPage()`、`securityPage()`、`content_store.py` 的 `public_script()`、`index.html` 的 `settings` | 首页、页脚和关于页同步，置顶关联，静态导出排除草稿 |
| 浅色和深色 | `:root`、`[data-theme]`、`updateThemeButton()`、`itfetter-theme` | 系统默认主题、手动切换、刷新恢复、对比度 |
| 本地预览 | [start-preview.bat](start-preview.bat) | 根目录 `index.html` 返回 HTTP 200，端口只在本机监听 |

公开路由格式为 `#home`、`#archive[/主题]`、`#post/文章ID[/小节号]`、`#notes[/笔记ID]`、`#notes/category/类别`、`#projects[/项目ID]`、`#about`。搜索覆盖已发布的文章、笔记和项目。管理后台通过本机 `/admin` 登录进入。主题偏好按浏览器和站点地址保存，后台草稿保存在项目目录。
