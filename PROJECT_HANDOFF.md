# 项目交接

## 当前进度

[分类移动入口精简](.harness/tasks/category-single-entry.md) 文章和笔记移除行内移动按钮，统一由顶部批量改分类操作。[PR #152](https://github.com/itfetter/itfetter-blog/pull/152) 已合入 979db3e51af03dad7f12f29c97d39dc608bea1d5。[PR](https://github.com/itfetter/itfetter-blog/actions/runs/53315318746)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/53315409753)、[镜像](https://github.com/itfetter/itfetter-blog/actions/runs/53315409698)通过。本版未单独授权部署，尚未上线，待用户验收。

[跨分类集中移动](.harness/tasks/category-across.md) 批量改分类默认列出当前组全部内容，支持跨分类勾选、仅看已选、跳过目标分类。[PR #149](https://github.com/itfetter/itfetter-blog/pull/149) 合入 00749938b6aac664f0b43a13ea8212fe7e4860f0。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/53295227984)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/53295330177)、[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/53295330180)通过，含跨分类 HTTP 回归、无效批次不写入及浏览器流程。已部署 00749938b6aac664f0b43a13ea8212fe7e4860f0，镜像 sha256:14b8cf5d320cf6e6d2eaf3e954ae553813255776892ed9d2a80e618ebe1309b7。保留回滚配置，独立核验运行版本、容器健康、首页和后台入口 HTTP 200，公网 styles.css 及容器 admin.js、styles.css、content_store.py 均与发布提交校验值一致。未改生产内容，跨分类写入仅在隔离环境测试，待用户验收。

[分类批量移动](.harness/tasks/category-batch.md) 文章、笔记在分类管理按标题筛选并批量移动，保留其他分类中的版本。[PR #146](https://github.com/itfetter/itfetter-blog/pull/146) 已合并 7be48fa。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/53291182125)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/53291281036)、[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/53291280998)通过，覆盖隔离 HTTP 批量迁移、无效请求不写入、草稿隔离和浏览器搜索、取消、提交。已部署 7be48fa83fc93c3e2beb1ccbf561cb72b204d2d5，镜像 sha256:f397ab4076518f5a4e576116f09b49531ae74455f5a730d5697dddef167b5ba2。保留旧配置，容器健康，首页及后台入口可达，公网 styles.css 和容器 admin.js、styles.css、content_store.py 校验值一致。未写生产内容，实际移动已在隔离环境验证，待用户验收。

[列表返修](.harness/tasks/paste-numbering.md) 使用 Markdown 可见文字匹配编号。[PR #144](https://github.com/itfetter/itfetter-blog/pull/144) 已上线 495ff3d681ee89302233f84367c49f665119a416。[PR](https://github.com/itfetter/itfetter-blog/actions/runs/53283188279)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/53283267226)、[镜像](https://github.com/itfetter/itfetter-blog/actions/runs/53283267146)通过。容器健康，首页与后台可达，公网及容器 markdown.js SHA256 与提交一致。未写生产内容，待源应用验收。

[粘贴编号](.harness/tasks/paste-numbering.md) 按列表正文恢复外层序号。[PR #142](https://github.com/itfetter/itfetter-blog/pull/142) 已上线 777e5b6eaf08daa4ad877917309c1fda31a4a2be。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/52721066425)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52721193986)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52721193985)通过。容器健康，首页、后台、markdown.js 可达，三文件 SHA256 与提交一致，未写生产内容，待用户验收。

[固定开发分支](.harness/tasks/agent-branches.md) Codex 复用 `codex`，Gemini 复用 `gemini`，PR 合入 `main`。

[多级列表](.harness/tasks/nested-lists.md) 文章、笔记共用编号与层级。[PR #140](https://github.com/itfetter/itfetter-blog/pull/140) 已上线 9e99f4bfc2ea3f9693f4bf965597a1b427e56d02。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/52719211958)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52719373156)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52719373108)通过。容器健康，首页、后台、markdown.js 可达，三文件 SHA256 与提交一致，未写生产内容，待用户验收。

[双端预览](.harness/tasks/page-device.md) 五页可切换桌面和手机，设备选择不提交。[PR #139](https://github.com/itfetter/itfetter-blog/pull/139) 已上线 8761034cd93a493b39fb50f72765316f4c8ffc24。[PR 验证](https://github.com/itfetter/itfetter-blog/actions/runs/52498690804)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52498862471)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52498862436)通过。服务健康，首页、后台及预览入口可达，admin.js、index.html、styles.css 摘要匹配。未写生产设置，待用户验收。

[关于保存栏](.harness/tasks/about-save-sticky.md) 五页统一底部吸附。[PR #138](https://github.com/itfetter/itfetter-blog/pull/138) 已上线 a8b0d3e08d975dad34985917f72703f4f82bc3b0。[PR 验证](https://github.com/itfetter/itfetter-blog/actions/runs/52495605189)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52495749149)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52495748988)通过。容器健康，首页后台入口可达，线上 styles.css 两条吸附规则已核对，未写生产设置，待用户验收。

[三页横幅](.harness/tasks/section-24.md) 文章、笔记、项目各八景，预览共用。[PR #137](https://github.com/itfetter/itfetter-blog/pull/137) 已上线 9fd769329647e2e1e8c3b1813695896832be6c54。[PR 验证](https://github.com/itfetter/itfetter-blog/actions/runs/52474728563)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52474882311)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52474882319)通过。容器健康，首页后台入口可达，线上 CSS 与脚本包含新规则，24 图均 200 且大小匹配。未改生产设置，待用户验收。

[关于小屋八景](.harness/tasks/cottage-eight.md) 四季昼夜独立图片，预览共用。[PR #136](https://github.com/itfetter/itfetter-blog/pull/136) 已上线 450fb5c69b8c31ac9c59774bf89265cf4e6b67ae。[PR 验证](https://github.com/itfetter/itfetter-blog/actions/runs/52471529181)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52471649554)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52471649550)通过。容器健康，首页后台入口可达，线上 CSS 八条规则、八张图均 200 且大小匹配。未改生产设置，待用户验收。

[动效跟随](.harness/tasks/motion-inherit.md) 子页动效增加跟随首页，保留已有选择。[PR #135](https://github.com/itfetter/itfetter-blog/pull/135) 上线 c1a131d48af0ecee7d7da36b18ca4f74db614cd7。[PR 验证](https://github.com/itfetter/itfetter-blog/actions/runs/52468781569)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52468890759)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52468890845)通过。服务健康、首页后台入口可达，四文件摘要一致，未写生产设置。待用户验收。

[五页场景](.harness/tasks/page-scenes.md) 子页季节和昼夜默认跟随首页，支持独立设置。[PR #134](https://github.com/itfetter/itfetter-blog/pull/134) 上线 ddf5c70fbf0178c58fa66aa7e8196eb4f712cb6e。[PR](https://github.com/itfetter/itfetter-blog/actions/runs/52467097973)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52467200195)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52467200203)通过。服务健康、首页后台入口可达，admin.js、lighthouse.js、content_store.py 和 styles.css 摘要一致，未写生产设置。待用户验收。

[关于小屋](.harness/tasks/cottage-season.md) 共用首页季节昼夜，独立动效。[PR #133](https://github.com/itfetter/itfetter-blog/pull/133) 上线 12288929de29fbb6112d38c176999afcca3b949f。[PR](https://github.com/itfetter/itfetter-blog/actions/runs/52463860515)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52464065532)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52464065596)通过。服务健康、首页后台入口可达，admin.js、index.html 和 styles.css 摘要一致，未写生产设置。待用户验收。

[五页统一保存](.harness/tasks/page-batch.md) 切页保留编辑，统一校验写入。[PR #132](https://github.com/itfetter/itfetter-blog/pull/132) 上线 4aa534f9f46d54bc4a1379148f213f71a0ce7710。[PR](https://github.com/itfetter/itfetter-blog/actions/runs/52462547176)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52462703013)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52462703074)通过。首次部署摘要检查中止，核实旧版本及配置摘要后复验成功。服务健康、首页后台入口可达，admin.js 和 content_store.py 摘要一致，未写生产设置。待用户验收。

[关于移入页面设置](.harness/tasks/about-page-tab.md) 五页共用导航，保留关于独立保存和原链接。[PR #131](https://github.com/itfetter/itfetter-blog/pull/131) 已上线 a6aae5813a702d935fc4848d3f8d292de8377175。[PR](https://github.com/itfetter/itfetter-blog/actions/runs/52444504039)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52444607132)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52444607203)通过。部署命令中断后复核生产版本已生效，容器健康，首页和后台入口可达，脚本样式摘要一致。未在生产改数据，待用户验收。

[首页统一站点资料](.harness/tasks/unified-home-identity.md) 移除基本信息，旧横幅自定义文字优先，保存后统一使用站点字段。[PR #130](https://github.com/itfetter/itfetter-blog/pull/130) 合入并上线 962eecc61db10d5326db37cf65950d46b381ed73。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/52443164664)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52443265489)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52443265534)通过。生产健康，首页、后台入口可达，index.html、admin.js 与 styles.css 摘要一致。未登录生产后台改数据，用户验收待定。

[页面设置与首页侧栏](.harness/tasks/home-card-page-settings.md) 首页侧栏移入页面设置并实时预览，沿用原字段。[PR #129](https://github.com/itfetter/itfetter-blog/pull/129) 合入并上线 449d8128b602f99ee163bc21e51f269300fd5619。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/52438048384)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52438249506)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52438249613)通过。生产健康，首页、后台入口可达，admin.js 与 styles.css 摘要一致。未登录生产后台改数据，用户验收待定。

[基本信息去重](.harness/tasks/general-without-preview.md) 首页预览仅在页面横幅，保留站点资料和默认回退。[PR #128](https://github.com/itfetter/itfetter-blog/pull/128) 合入并上线 a8cbcc309d86632e69b95d6ab63b93fda995026f。[复验](https://github.com/itfetter/itfetter-blog/actions/runs/52436196243)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52436300731)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52436300723)通过。生产健康，首页、后台入口可达，admin.js 与 styles.css 摘要一致。未登录生产后台改数据，用户验收待定。

[五页动效](.harness/tasks/banner-motion-modes.md) 预览与前台共用自动、始终开启、关闭。旧开启按自动。[PR #127](https://github.com/itfetter/itfetter-blog/pull/127) 合入并上线 5dc5a273856a1f0fc9f602f7bdce55fe2230f91a。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/52428754219)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52428861498)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52428861528)通过。生产健康，首页、后台入口可达，五文件摘要一致。未登录生产后台或更改开关，用户验收待定。

[关于横幅动效](.harness/tasks/about-ambient.md) 修复季节氛围图层和预览，保留访客减少动态效果偏好。[PR #126](https://github.com/itfetter/itfetter-blog/pull/126) 合入并上线 dd6f283。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/52425866121)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52426019198)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52426019136)通过。生产健康，首页、后台入口可达，三文件摘要一致。未登录生产后台或更改开关，用户验收待定。

[设置区重整](.harness/tasks/settings-refresh.md) 基本信息、页面横幅、关于本站、AI 封面、安全与导出。关于横幅随资料一起保存，复用原字段。[PR #125](https://github.com/itfetter/itfetter-blog/pull/125) 合入 5c4ca73，[检查](https://github.com/itfetter/itfetter-blog/actions/runs/52423333069)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52423446157)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52423446172)通过。生产健康，首页、后台入口可达，四个改动文件摘要匹配。未在生产登录或写入，未用真机。

[设置分页](.harness/tasks/settings-pages.md) 侧栏统一进入站点设置，顶部切换站点外观、关于页、AI 封面、安全与导出。旧 #about 直达保留。[PR #124](https://github.com/itfetter/itfetter-blog/pull/124) 合入 279ee0f，[检查](https://github.com/itfetter/itfetter-blog/actions/runs/52273128800)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52273270999)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52273270992)通过。生产健康，首页、后台入口可达，后台三文件摘要匹配。未在生产登录或写入，未用真机。

[终端联系方式](.harness/tasks/terminal-contact.md) contact 邮箱点击复制，GitHub 新标签打开。[PR #123](https://github.com/itfetter/itfetter-blog/pull/123) 合入 4c6895b，[检查](https://github.com/itfetter/itfetter-blog/actions/runs/52270285542)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52270399101)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52270399146)通过。生产健康，页面和样式摘要匹配。公网同尺寸双端复查通过，未写系统剪贴板，未用真机。

[复制邮箱](.harness/tasks/copy-email.md) 联系卡点击复制地址，取代 mailto，终端不变。[PR #122](https://github.com/itfetter/itfetter-blog/pull/122) 合入 8bdafa6，[检查](https://github.com/itfetter/itfetter-blog/actions/runs/52247082134)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52247198998)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52247198915)通过。已上线，容器健康，index.html 摘要一致，公网双端模拟复查通过，未写系统剪贴板。

[关于页管理](.harness/tasks/about-manager.md) 支持资料、模块、工具、终端和联系方式实时预览。原横幅仍在站点设置。联系卡及 contact 使用公开邮箱，移除 Issues 和提示语。[PR #121](https://github.com/itfetter/itfetter-blog/pull/121) 合入 f5de849。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/52245336401)、[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/52245434993)、[镜像](https://github.com/itfetter/itfetter-blog/actions/runs/52245434936)通过。生产容器健康，五个运行文件摘要一致。公网 1280 和 375 宽 Chrome 复查 stack、contact 与邮箱卡通过。未用真机，未写生产后台。

[关于页卡片与交互](.harness/tasks/about-bento.md)已通过 [PR #120](https://github.com/itfetter/itfetter-blog/pull/120) 合入 5389400。[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/52239564678)和[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52239564704)通过，生产容器健康、文件摘要匹配，公网桌面和手机模拟复查通过。自定义横幅和减少动态效果使用隔离环境验证，未验真机。

[每次修改独立建卡](.harness/tasks/harness-task-policy.md)已写入项目 AGENTS.md，覆盖纯文档修改、验证和上线回写。本次仅更新文档，无需部署。

[Harness 历史补录索引](.harness/ARCHIVE.md)按功能关联提交、验收范围和后续调整。本次只整理文档，未重新测试或部署。

### DeepSeek 自由设计

[PR #119](https://github.com/itfetter/itfetter-blog/pull/119) 合入 223c98a，[主线检查](https://github.com/itfetter/itfetter-blog/actions/runs/52214371368)和[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52214371428)通过。生产部署 sha256:119df9a1c0b60f36e5c2669d926b3fd7c0bef5948b205dae2fc66e4e8e8cd02a，容器健康，公网首页、后台入口可访问，admin.js、cover.js、styles.css、server.py 摘要匹配。未在生产登录态重复付费生成，未验真机。

后台「设计封面」保留 10 种模板。登录后 POST /admin/cover 的 generate 支持 provider=svg，复用 DeepSeek 密钥，返回 kind 和 svg。只接受静态图形、文字及本地渐变等白名单内容，校验失败返回 502。浏览器以图片解码，选用才上传 PNG。切换模式保留预览，退出不替换原图。已发出的请求可能计费。

服务器以测试标题真实调用一次，未使用草稿，收到可解析 SVG。用同一份返回在隔离 Chrome 1200×690、375×760、320×544 手机模拟验收，查看模板、空态、自由设计、暗色短屏，优化模式按钮和状态可见性后逐张复查。桌面与 375 宽选用生成 PNG，320 宽取消保留原图。样图小字密集，随后收紧提示词要求只保留标题。隔离 HTTP 与非法 SVG 拒绝检查通过。未在生产后台写文章。

### 智能模板封面

[PR #118](https://github.com/itfetter/itfetter-blog/pull/118) 合并至 4497ae2，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/52205227469)、[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/52205227468)通过。已上线 sha256:57573f48cb7722990bd65860813f06b265e7a30b36792e301d5df2f6c177c188，容器健康，公网首页和后台入口可访问。admin.js、cover.js、styles.css、server.py 与主线摘要一致。未登录生产后台或在真机上验证。

移除百炼入口和调用，旧 creative 请求返回 400，不删除已有图片或历史密钥。仅 DeepSeek 智能选版，增加黑胶唱片、入场票根、报刊头版。弹窗仅中间滚动，顶部关闭和底部取消固定。隔离 Chrome 1200×612、手机模拟 375×760、320×540 逐张查看，修正票根长标题挤压标签并复查。验证选用、缺密钥提示、取消、遮罩、Esc 保留原图。隔离 HTTP 通过，模拟模型返回，未发起付费请求。

### 封面双模式（历史）

c3f8409 [验证](https://github.com/itfetter/itfetter-blog/actions/runs/52202753682)及[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52202753704)通过。生产镜像 sha256:cbcf8470af10860c2ea0d947cea7c10a17f9c7bbba8adde6c9b061cc9fb74276 健康，admin.js、styles.css 和 server.py 摘要与 Git 一致。公网首页、后台登录、样式 200，含新版规则。未登录生产后台或使用真实生图密钥，模型权限、实际耗时、付费返回与画面质量待验证。

默认快速模板沿用 DeepSeek。生产容器无法连接 OpenAI，百炼北京域名可达，选择 qwen-image-2.0 同步接口。/admin/cover 的 creative 与 template 分开保存密钥，沿用已有加密存储（槽 2 与 1）和会话回退。仅发送标题、摘要和补充要求给百炼。服务器读取临时 OSS 图片后返回 PNG 数据，选用才走原媒体上传。关闭生成窗口不会取消上游计费。

隔离 Chrome 1280 与 375 手机模拟逐张目视设置、双模式、空状态、图片预览并切换回原模式、选用图片和保存草稿。模拟百炼与 OSS 响应，不含真实付费生图、生产账号写入或真机测试。

### 文章与笔记自动保存

cf54b8a [验证](https://github.com/itfetter/itfetter-blog/actions/runs/52121790557)及[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52121790608)通过，含已发布笔记修订隔离。生产镜像 sha256:f4abc86000a980e8698128f9d32af59ed3b566ac7fb02e36b1506aa2079e6d09 健康，admin.js 与 content_store.py 哈希同 Git。公网 /admin 与 /content.js 均 200，公开文章及笔记无 draft。未操作生产稿件。

文章和笔记统一以已有草稿或未发布修订为自动保存条件。新建、发布后首次修改需手动保存草稿。停笔约 1.2 秒、连续修改约 10 秒、切到后台及恢复联网时尝试保存。已排期内容保持手动。已发布笔记沿用文章的嵌套 draft，公共读取剔除修订。保存未完成时关闭页面有丢失最近修改的风险。

隔离 Chrome 1280 和 375 手机模拟逐张目视文章和笔记底栏，首次点击前无编号，保存后编辑、重载重开、再次自动保存均沿用原编号。手机模拟笔记拦截保存请求后提示失败，解除并触发联网事件后保存成功。未使用真机。

### 横幅降级与前端异常

8bbcd2c [验证](https://github.com/itfetter/itfetter-blog/actions/runs/52096178559)及[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/52096178535)通过。生产镜像 sha256:cece6443c4a91c03136da0dc425953ee5ebb5ee01e403fe5405fb4de6086e782 健康，首页、后台脚本、前后端诊断文件哈希均匹配。公网 Chrome 1280、375 模拟逐张目视正常冬夜和拦截脚本后的静态海岸、文章列表，实点归档成功。仅测试浏览器拦截异常上报，日志详情在隔离环境验证，未登录生产后台。

拦截 lighthouse.js 后旧版首页缺失标题并上报 ReferenceError。该路径可复现，旧爬虫事件的确切原因未知。新版使用静态白天海岸，保留首页文案、导航和列表。前端与服务端只允许固定资源名、常见错误模板和最多五个同源文件行列位置，不保存原始栈或 URL。无可识别栈帧时只显示可用字段。

本地隔离 Chrome 1280 和 375 手机模拟逐张检查正常和降级首页、后台日志详情。两端均能进入归档，无横向溢出。阻断样式表和脚本分别收到资源异常。命名脚本模拟变量缺失显示消息、列号和两层调用位置。未用真机。

### 系统日志红点

[验证](https://github.com/itfetter/itfetter-blog/actions/runs/51944852790)和[镜像](https://github.com/itfetter/itfetter-blog/actions/runs/51944852847)通过。生产 Compose 已由 92c4bd2 切至 98339b8，摘要 sha256:1e34ba5ee379f2a0c58d96cbb1d59fe1a27f0a3aa2359fdfb67d17d10743cc72，健康检查通过。容器四个改动文件 SHA-256 与 Git 一致。公网首页和样式 200，含红点规则，未登录提醒接口 401。验收请求 6a31d97c2c71a94f 在生产 recent() 中为最新警告（401 未携带会话凭据）。未登录生产后台目视复验，未在生产制造 500。

部署入口提示：经授权使用本机 ~/.codex/connections.local.json 中的云服务器配置，通过运行容器的 Compose 标签确认实例目录。禁止将配置内容写入仓库。

登录后、回到前台和可见时每分钟请求受登录保护的 /admin/logs?format=alert，只返回最近千条中最新警告或错误的编号。打开或刷新系统日志成功后按浏览器记住已读编号。隔离 Chrome 1280 展开与收起、375 手机模拟已逐张查看，手机红点位置调整后复查。401 警告触发、读取清除、重载保持、模拟 500 再提醒通过。未用真机。

### 日志来源与版本

仅生产回环代理采信经地址校验的 X-Real-IP，要求代理覆盖该头，不读 X-Forwarded-For。UA 过滤常见敏感标记并截至 512 字符。X-Blog-Source: verification 仅为自报，其他来源根据 UA 推断。认证失败原因仅管理员日志显示。客户端已丢弃 Cookie 时只能判定无凭据，已清理的会话无法区分过期与撤销。发布镜像通过 BLOG_REVISION 记录 Git 提交。隔离 Chrome 1280、375 触屏模拟检索错误密码、展开并目视核对五类字段及长 UA，无横向溢出，未用真机。[PR #116](https://github.com/itfetter/itfetter-blog/pull/116) 合入 92c4bd2，[验证](https://github.com/itfetter/itfetter-blog/actions/runs/51943696503)及[构建](https://github.com/itfetter/itfetter-blog/actions/runs/51943696479)通过。生产镜像 sha256:e762808099cd006ec80c35206289a010bb20d949217c15e27040470d85f4c08c 健康，脚本摘要和版本一致。公开评论接口 200 与后台内容接口 401 均按编号核对到公网来源、自动验收标记、UA 和版本，401 原因为未携带会话凭据。未登录日志接口 401。未使用生产账号试错。

### 系统日志

后台站点设置下方独立入口 /admin#logs。旧 /admin/logs 登录后跳转，GET /admin/logs?format=json 仅管理员可读，合并轮换文件最近 1000 条，分 50 条展示。北京时间、关键字、级别、模块、身份、日期范围和编号查询。展开看脱敏摘要、调用位置、页面和上一页，按 clickId 查看同次操作。浏览器和来源是客户端线索，旧记录不补填。隔离 Chrome 1280 和 375 宽触屏模拟实测菜单、组合筛选、重置、操作关联及展开，复查列表和详情截图，未用真机。[PR #114](https://github.com/itfetter/itfetter-blog/pull/114) 已合入 fec47f5，[验证](https://github.com/itfetter/itfetter-blog/actions/runs/51941981069)和[构建](https://github.com/itfetter/itfetter-blog/actions/runs/51941981184)通过。用户确认后已部署镜像 sha256:579371da3892217585782ecb487e4432cb06c94c26d83e5530e8830e87f3a964，生产容器健康，admin.js、diagnostics.py、studio.html 摘要与 fec47f5 一致。公网首页和后台登录页 200，未登录访问旧日志入口和 JSON 接口均为 401，直接访问 /requests.log 为 404。生产 recent() 按编号匹配验收请求，后台登录页与公开评论接口分别标识未登录和访客。未登录生产后台，登录后交互在隔离环境验收。

### 请求日志

GET /admin/logs 仅管理员查看当前文件最近 200 条。数据目录 requests.log 每 1 MiB 轮换，保留两份旧文件。按响应 X-Request-ID 查 id，clickId 关联最近 5 秒点击，仅作线索。POST /api/client-error 接收前端枚举和行号，每页最多发送 4 次，客户端信息不可信。只记录受限字段和返回摘要，不存原始请求体、凭据和评论。静态导出需带 diagnostics.js，错误上报依赖服务端。隔离 Chrome 375 和 1280 宽度模拟点击后脚本报错及点赞 404，目视入口和详情，核对筛选、编号关联和无横向溢出。未用真机。[PR #112](https://github.com/itfetter/itfetter-blog/pull/112) 合入 bd9d3a4，[验证](https://github.com/itfetter/itfetter-blog/actions/runs/51922991728)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51922991720)通过。用户确认后已部署镜像 sha256:a45c4e6eb4be66166ebf1b247b97789f60531e2827fdfe922f363d1263d26a91，容器健康，diagnostics.py 和 diagnostics.js 摘要与 bd9d3a4 一致。线上首页加载脚本，未登录 /admin/logs 返回 401，/requests.log 返回 404。按 X-Request-ID 核对生产日志，GET /api/comments 返回 200（f313ea6c0ed63bde），GET /admin/content 返回 401（11830cdcb843cbf3），耗时和响应长度均已记录。未登录生产后台，日志详情和模拟异常在隔离环境验证。

### 横幅单开关

替代下方旧版独立播放方案。移除播放按钮和临时状态，后台各页预览跟随各自场景动效，前台继续尊重减少动态效果。隔离 Chrome 1280×850 和 375×850 触屏模拟切换两种系统偏好和首页动效，目视冬夜开关截图，检查文章横幅播放、前台偏好及无横向溢出，未用真机。[PR #110](https://github.com/itfetter/itfetter-blog/pull/110) 合入 3b68a41，[验证](https://github.com/itfetter/itfetter-blog/actions/runs/51890144205)和[构建](https://github.com/itfetter/itfetter-blog/actions/runs/51890144214)通过。生产镜像 sha256:77ba1187e3504f78f06feea19e2deab1751769d45545ccea9276ca1b00830308 健康，admin.js 和 styles.css 摘要一致，公开首页两个视口均在 reduce 下隐藏动效、正常偏好下显示。后台使用隔离数据验证，未登录生产后台。

### 横幅预览

首页季节、昼夜和动效原在文案下方，系统减少动态效果又隐藏动画层。三项现移至预览正下方，播放与暂停只改变后台预览，切换横幅或修改动效选择即重置。Chrome 隔离数据 1280×850 和 375×850 触屏模拟均操作冬夜和夏夜播放、暂停，检查关闭状态临时播放、切换文章再返回、前台两种系统偏好。逐张目视冬夜播放前后截图，无横向溢出。未测真机。[PR #108](https://github.com/itfetter/itfetter-blog/pull/108) 合入 9fd29e4，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51727817019)及[构建](https://github.com/itfetter/itfetter-blog/actions/runs/51727817032)通过。CI 检查站点关闭时播放后仍保存为关闭。生产镜像 sha256:98c36af5e4e0175aae74fdeb42351b7646230a66f3235f32e2e0d2f03d98b078 健康，admin.js 和 styles.css 摘要一致。线上首页双端模拟 reduce 隐藏、no-preference 显示，未登录生产后台或修改线上设置。

### 拼音首字母

原先只拼接全拼，kbsj 无结果。search.js 在标题和分类按原字匹配全拼、首字母与中文混输，至少两字符，直接匹配优先，沿用现有读音及按需加载。Chrome 1280 桌面、375 手机触屏模拟均检查 kbsj、KBSJ、卡巴sj、kabasj启动盘、qdp、dl 和全拼，目视确认原文高亮，未用真机。[PR #106](https://github.com/itfetter/itfetter-blog/pull/106) 合入 2eb5966，[验证](https://github.com/itfetter/itfetter-blog/actions/runs/51716713476)及[构建](https://github.com/itfetter/itfetter-blog/actions/runs/51716713482)通过。生产镜像 sha256:c9bc42afffb1214386a584263366485c1a8007d318a3f214ece0bcba8481d511 健康，search.js 摘要吻合。线上同视口复验上述输入及历史、清空，kbsj 仅命中《卡巴斯基启动盘制作》且高亮前四字。

### 站内搜索

首次打开按需加载 search.js，复用已发布内容。标题、分类、摘要、正文加权匹配，中文按浏览器分词，标题与分类支持常用拼音和英文单处拼写容错，多音字不保证。打开结果后仅在本机保留最近五个词。Chrome 1280 和 375 触屏模拟均实测卡巴启动盘、kabasiji、代理配置教程、proxifer、markdwn，检查首屏无搜索脚本、筛选、清空、打开及历史复用删除，逐张查看结果、空状态及历史截图。未用真机。[搜索 PR #102](https://github.com/itfetter/itfetter-blog/pull/102) 主线验证通过，[首次构建](https://github.com/itfetter/itfetter-blog/actions/runs/51628857638) 因 .dockerignore 白名单遗漏 search.js 失败。新增静态资源须同时检查服务路由、Dockerfile 和 .dockerignore。[修复 PR #103](https://github.com/itfetter/itfetter-blog/pull/103) 合入 1259df7，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51629211434)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51629211450)通过。生产镜像 sha256:a2797d00ba32f82e94fd2617e1e24372291992864cfdb50ddc6608de3d18dc6b 健康，search.js、index.html 和 styles.css 摘要与主线一致。线上 Chrome 桌面 1280 与手机模拟 375 复验搜索、筛选及历史。发现正文片段夹带图片路径和格式符，标题命中优先展示简介，正文去掉图片与常用格式标记。[摘要修正 #104](https://github.com/itfetter/itfetter-blog/pull/104) 合入 637c601，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51630046002)与[构建](https://github.com/itfetter/itfetter-blog/actions/runs/51630046039)通过。生产镜像 sha256:21fa165617d8f89c8e1d709d06a82e0321402073979074dfe3201836d9aeb960 健康，三份文件摘要一致。线上双端复查 proxifer 的简介和高亮，未再显示图片路径。

### 链接编辑

文章和笔记的文档编辑模式共用链接浮窗。悬停或点按已有链接可打开、复制、编辑和取消链接。段内选择普通文字可用链条图标或 Ctrl/Cmd+K。沿用 Markdown 的 HTTP(S) 链接格式，显示文字不支持方括号。Esc 取消，修改走现有撤销和保存流程。

隔离 Chrome 桌面 1280、375 触屏模拟检查文章与笔记的富文本和 Markdown 粘贴、编辑、网址校验、斜体保留、复制反馈、取消链接、Esc、打开本地目标、工具栏或快捷键添加、预览及隔离发布，截图复核浮窗和表单。使用模拟剪贴板输入，未用真机或登录第三方文档。[PR #100](https://github.com/itfetter/itfetter-blog/pull/100) 合入 39168cb，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51622517844)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51622518080)通过。拉取镜像时长时间没有输出，检查分层下载大小仍在增长，最终通过独立连接确认生产镜像 sha256:341a77ecee3ae98c90458026febeb88be00eede76aa18552b56972933ab83773 健康，admin.js 和 styles.css 摘要与主线一致。

### 文章和笔记六级标题

共享正文标题样式，保留文章页标题和笔记专注阅读标题。默认字号下桌面一级到六级分别为 28、22、20、18、17、16px，760px 及以下为 24、20、18、17、16、15px。Chrome 1280 和 375 触屏模拟使用相同 Markdown，隔离数据截图复查文章与笔记编辑、预览、发布和笔记专注阅读，共 14 个画面。比对六级字号、字重、行高、上下间距、字距一致。未用真机。[PR #98](https://github.com/itfetter/itfetter-blog/pull/98) 合入 9c933a0，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51562990239)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51562990301)通过。生产镜像 sha256:3ed578fe70d75f2bee0be88839cca634b4dda6043242ee0b5c6ae291a2860647 健康，styles.css 摘要与主线一致。

### 文章正文标题

此前正文一级与二级在阅读视图均为 h2，编辑器两级同字号。现保留原始 data-heading-level 供样式和目录共用。文章编辑、预览与发布页一级和二级桌面 28/22px、手机 24/20px，文章大标题不变。隔离 Chrome 1280 和 375 手机模拟对同文三个视图截图并比对字号、字重、行高、上下间距和字距，复查长标题换行与分级目录。未用真机。[PR #96](https://github.com/itfetter/itfetter-blog/pull/96) 合入 39f2cb4，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51559936669)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51559936589)通过。生产镜像 sha256:cd428df04c2002bd21088e56b3a280bdd4ceeac2c9267bda61e858fd3b99a8e0 健康，index.html、markdown.js 和 styles.css 摘要与主线一致。线上原文 5d89c6eb3edc 在 1280 和 375 模拟宽度实测 28/22 和 24/20，目录 2.1 保留。

### 文章目录层级

阅读页把正文一级和二级都渲染为 h2。目录改读原始 Markdown 标题级别，按实际父级缩进、分级编号，保留顺序锚点与高亮。核对线上 Proxifier 文章原始标题；本地用同类标题和长正文在 Chrome 1280、1100 桌面与 375 手机模拟复查缩进、折行、手机展开、2.1 跳转 /3 和当前项，未用真机。[PR #94](https://github.com/itfetter/itfetter-blog/pull/94) 合入 ee22c0c，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51557450797)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51557450763)通过。生产镜像 sha256:dd768ecb44bce33799d73a76a6d74cc93e8caf53ffe634f8805571b159093efa 健康，index.html 和 styles.css 摘要与主线一致。线上原文 5d89c6eb3edc 在 1280 和 375 模拟宽度实看目录及跳转，2.1 开启HTTP支持定位 /3 并高亮。

### 表头拖动

文章和笔记原先把调宽、调高的拖动区覆盖在正文分隔线上。现仅在字母栏竖线调列宽、行号栏横线调行高，边线两侧均可拖动。触屏拖完保留行列标，方便连续调整。隔离 Chrome 1280 桌面和 375 触屏模拟检查实际拖动、正文边界、跨格选择、预览发布和重开。复查截图，桌面蓝线仅位于行列标，手机可连续调整，未用真机。[PR #92](https://github.com/itfetter/itfetter-blog/pull/92) 合入 209b4c1，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51542271696)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51542271757)通过。生产镜像 sha256:2f35a00646b8398e0ce8db1be5abbf878cc22269ace7441899f7d48460d398c2 健康，admin.js 和 styles.css 摘要与主线一致。

### 表格拖选与粘贴空行

文章和笔记在同一表格内按住鼠标跨格拖选矩形，单格内保留原生文字选择。选区复用底色和对齐工具栏，选区标记不进撤销快照。粘贴标题时整篇 Markdown 重建曾吞掉相邻空段，insertBlocks 现仅重建受影响的块，存储格式不变。

本地隔离 Chrome 1280 和 375 宽检查正反向鼠标拖选、四格配色与对齐、选区外内容、预览发布重开；手机宽度用鼠标拖选、触屏操作工具栏。模拟飞书标题剪贴板，按六次 Enter 后粘贴到第二个空段，截图复查前一行和后四行保留且可续写。未使用真机或真实飞书剪贴板。桌面复查格内文字选择，拦截跨格拖动已选文字造成的内容移动。[PR #90](https://github.com/itfetter/itfetter-blog/pull/90) 合入 09fa582，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51538375175)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51538375171)通过。生产镜像 sha256:938e5758681461b85c6c59af05e873c376c3cdc3750a77bbea6fc2543be31e4d 健康，admin.js、markdown.js、styles.css 摘要与主线一致。

### 单元格格式

文章和笔记可点单元格、行号、列标或左上角，再选底色、水平和垂直对齐。表后 table-format 注释按行保存，区分文字高亮和整格底色。桌面移到表格右侧空白隐藏悬停行列标，主动选中行列或全表时保留操作。Chrome 1280 桌面与 375 触屏模拟用隔离数据检查配色、清除、对齐、尺寸、Markdown 切换、预览、发布与重开，未用真机。复查首块表格上方预留工具栏位置，避免遮住插图按钮。[PR #88](https://github.com/itfetter/itfetter-blog/pull/88) 合入 db14bbf，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51535816754)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51535816737)通过。生产镜像 sha256:4c4fe122cb5939a38fee79223176f3cb046726dfc7b09366ac553b3cae5097f7 健康，admin.js、markdown.js、styles.css 摘要与主线一致。

### 表格行列选择

文章与笔记共用编辑器工具层，悬停或点入表格显示列字母和行号，选行列高亮并打开增删菜单。左上角三角用浏览器选区选中表格，编辑标记不进正文。Chrome 1280×900 鼠标和 375×900 触屏模拟操作并目视检查整表、行列增删、尺寸拖动、撤销重做、预览、隔离发布与重开。修正触屏点回单元格残留全选，移开遮挡选中列的菜单，复查横滑列标和整表选区文本。未使用真机。[PR #86](https://github.com/itfetter/itfetter-blog/pull/86) 合入 633cca2，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51531432643)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51531432613)通过。生产镜像 sha256:547be100960c1083612e3804ff009afba9b3ea22b9b4230ffe5d3bca7fb6e7a3 健康，admin.js、styles.css 摘要与主线一致。

### 表格尺寸

文章和笔记在编辑区拖动列右边或行下边，手机先点单元格。admin.js 复用表格工具层和编辑历史，markdown.js 在表格末尾用 table-size HTML 注释保存像素列宽和行高（0 为自动）。列宽最小 64px，行高受文字撑开，宽表内部横滚。无尺寸时沿用自动布局。

Chrome 1280×900 鼠标和 375×900 触屏模拟均检查文章、笔记拖动、撤销重做、Markdown 切换、预览、隔离发布和重新打开。逐图复核后修正表格缩窄时外框残留空白。未用真机。[PR #84](https://github.com/itfetter/itfetter-blog/pull/84) 合入 9c2dff4，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51529332504)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51529332622)通过。生产镜像 sha256:66dee43de20f53000527d9c79622f91ae24ce912959bddd481736b00de4b075e 健康，admin.js、markdown.js、styles.css 摘要与主线一致。

### 阅读页代码块换行

共享 codePanel 在复制左侧提供独立换行开关，默认横滚。行号定位到源行开头，折行不改代码。Chrome 1280×900 和 375×900 触屏模拟均操作并查看文章、展开笔记、专注阅读与后台预览，长链接可换行和还原，空行编号、相邻代码块正常。桌面文章和手机模拟笔记另拦截剪贴板写入参数，核对与原文一致，未改系统剪贴板。未用真机。[PR #82](https://github.com/itfetter/itfetter-blog/pull/82) 合入 cb33b05，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51528012214)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51528012202)通过。生产镜像 sha256:394a4d25c3d6c46faf7e92875666bf14856170367799c93bb94772be499aa13d 健康，admin.js、markdown.js、styles.css、index.html 摘要与主线一致。

### 代码块与表格排版

styles.css 统一代码和换行测量字体，保留英文等宽并优先使用中文系统无衬线字体，行高 22px。表格 14px/21px，文件名去底色，顶对齐，编辑时保留浅色网格。三列以上最小列宽 9.25rem，改善手机说明列过窄的问题。Chrome 1280×900 和 375×900 触屏模拟逐一检查文章、笔记的编辑、预览和隔离发布。核对自动换行行号，手机表格横滑可到最后一列，页面未横向溢出。未用真机。[PR #80](https://github.com/itfetter/itfetter-blog/pull/80) 合入 35473f5，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51525385529)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51525385527)通过。生产镜像 sha256:baeaac8ad3f58f5cbdef3938c88b2726545f6d78a81bdd0a8bafab364351cf2f 健康，styles.css 摘要与主线一致。

### 代码块下方续写

末尾代码块此前未纳入编辑器空白点击判断。文章与笔记共用 writeBelow，点按末尾 pre 下方的编辑区新建普通段落。Chrome 1280×900、375×900 触屏模拟均实测并目视核对文章和笔记，输入后切到 Markdown，确认代码未变且正文在结束标记后，未见遮挡。回归见 blog_browser.cjs。未用真机。[PR #78](https://github.com/itfetter/itfetter-blog/pull/78) 合入 a96583f，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51521524699)和[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51521524552)通过。部署 sha256:acea361e6a13da7352db2d4e33b32d3e64bc6d9b298971742b7c97ea0e698180 后容器健康，admin.js 摘要匹配。

### 分类管理与图表后续写

后台 #categories 分组管理，文章保留 topics 键，笔记类别从现有 kind 去重读取，首次管理时保存 noteKinds 顺序。修改笔记分类名会改变分类筛选链接，单条笔记链接不变。删除非空分类必须指定迁入分类，SQLite 同一事务更新引用和草稿，保留最后一个分类。前台笔记仅展示有已发布内容的类别。
选中图片按 Enter 在后文前插入空段。末尾表格下方点按或在单元格 Ctrl/Cmd+Enter 续写，Tab 原行为保留。

本地 Chrome 隔离数据，1280×900 与 375×900 触屏模拟均操作并目视核对文章和笔记分类、新建、编辑、排序按钮、迁移确认、列表筛选、快捷创建、图片和表格后输入。桌面实拖并查看前台两页顺序。未使用真机。另用隔离 SQLite 核对迁移后修订草稿、笔记定时和条目 ID 保留。

[PR #76](https://github.com/itfetter/itfetter-blog/pull/76) 合入 b641929，[主线验证](https://github.com/itfetter/itfetter-blog/actions/runs/51506362221)、[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51506362304)通过。已部署 sha256:c811e35d1c44d7ed9d3ec2c342ca8508ac1542dd6fcfe6f634167bb8960fadc0，生产容器健康，admin.js、studio.html、content_store.py、styles.css、index.html 文件摘要与主线一致。未在生产执行分类写入测试。

[正文间距](.harness/tasks/code-language.md) 已完成本地桌面和手机模拟验证。文章与笔记编辑、预览、阅读统一排版，保留飞书富文本段内换行。已部署 d769ed3，生产容器健康，styles.css 和 markdown.js 的 SHA-256 与主线一致。

`cd20257` 已上线[代码块全选提示](.harness/tasks/code-language.md)和[文章正文居中](.harness/tasks/ui-polish.md)。关闭提醒按浏览器记忆，文章和笔记共用。桌面和手机模拟已验证，生产健康及文件已核对。

`f4376d1` 已上线[文章和笔记代码块分步全选](.harness/tasks/code-language.md)。代码块内 Ctrl+A 先选本块，再按选正文。隔离 Chrome 桌面和手机模拟验证复制与替换，生产健康及脚本已核对。

`20c1e0a` 已上线[桌面后台全宽布局](.harness/tasks/pr-8-gemini-admin-polish.md)。顶栏与工作区各侧留 20px，保留侧栏收展和拖动。隔离浏览器验证桌面及手机模拟，前台布局未改，生产容器健康且样式已核对。

`f6ad7a1` 已上线[侧栏一键收展和分隔线修复](.harness/tasks/pr-8-gemini-admin-polish.md)。保留拖动与双击复位，展开恢复之前宽度。桌面与手机模拟通过，生产容器健康，文件一致。

`11bb281` 已上线[后台侧栏拖动](.harness/tasks/pr-8-gemini-admin-polish.md)。宽度按浏览器记忆，双击边线恢复默认。桌面和手机模拟验收通过，生产健康和文件已核对。

`d0214f4` 已上线[文章与笔记正文格式修复](.harness/tasks/code-language.md)。旧稿不自动重写，选中文字后点击 Tₓ 清除行内格式。桌面和手机模拟已验收，生产健康与文件已核对。

`dfc074f` 已上线[图片四角缩放与对齐](.harness/tasks/issue-3-editor-image-upload.md)。编辑和发布共用相对宽度，隔离环境桌面和手机模拟验证通过，生产健康及文件已核对。

`c02c133` 已上线[编辑器图片预览](.harness/tasks/issue-3-editor-image-upload.md)。点一次选中，再点同图查看大图，支持缩放、原始尺寸和适应窗口。隔离后台桌面与手机模拟通过，生产健康和文件已核对。正在写作时先保存草稿再刷新。

`018423f` 已上线[编辑器代码块工具栏](.harness/tasks/code-language.md)。文章、笔记的文档编辑模式支持单块软换行和整块复制。桌面和手机模拟在隔离后台核对剪贴板和原文，生产容器健康且脚本与样式已核对。已打开的编辑页先保存草稿再刷新。

`edcfbc9` 已上线[示例笔记配图与移除收藏](.harness/tasks/notes-page-width.md)。保留时间轴、桌面日历、分类、搜索和专注阅读。四条示例自动配图，真实笔记沿用正文插图。测试修正 `7ccb7fd` 通过 CI，公网桌面及手机模拟已复核。

按站主本次要求，后续博客修改验证通过后直接上线，记录 Harness 和交接结果并对齐本地 main。若当次要求仅预览或暂不上线，以当次要求为准。

`3a0fb4b` 已上线[五页横幅管理](.harness/tasks/scene-settings.md)。在站点设置切换页面，分别预览、上传或恢复图片、编辑文案和动效，再统一保存。首页默认灯塔保留四季昼夜。隔离环境完成后台编辑与发布验证，公网桌面和手机模拟复查五页，未修改生产内容。

`012f134` 已上线[后台登录持久化](.harness/tasks/reader-settings.md)。旧会话需重新登录一次。新版默认 7 天，可勾选 30 天，后续更新继续挂载原数据目录。退出注销当前会话，改密注销全部会话。重启与到期已在隔离环境验证，生产已核对容器、表结构、桌面与手机模拟登录页和未登录访问限制。

`bbad2ca` 已上线[阅读时长估算](.harness/tasks/reader-settings.md)。首页与详情按中文、英文、正文图片和代码块统一计算。生产容器健康，公网桌面和手机模拟视口已核对同一篇文章的显示。

`b75260e` 已上线 [四季独立动效图层](.harness/tasks/lighthouse-motion.md)。首页和后台预览共用固定底图，移除造成路面晃动的整图视差和前景扭曲。冬季白天用静雪、夜晚用灯火，春夏秋分别使用花瓣、波光与萤火、落叶。原有季节、昼夜和动效设置继续生效。已在生产后台补验桌面与手机模拟视口，临时预览未保存。

`d43fbfc` 已上线 [首页 V4 全景动效](.harness/tasks/lighthouse-motion.md)。生产容器健康，公网首页和本地后台预览通过桌面与手机模拟视口检查。

`05d7877` 已上线 [首页 Canvas 场景动效](.harness/tasks/lighthouse-motion.md)。生产容器健康，公网首页桌面及手机模拟视口均确认新版画布持续更新。已在生产后台复核桌面和手机模拟视口的新版夜景预览，临时调整未保存。

`6aa2090` 已上线 [四季场景动效](.harness/tasks/lighthouse-motion.md)。后台「首页介绍 → 场景动效」可以预览和保存。

`de17d86` 已上线 [无固定光束与后台动效预览](.harness/tasks/lighthouse-motion.md)。可在「站点设置 → 首页介绍 → 灯塔动效」调整并保存。

已上线 [首页灯塔扫光与波纹](.harness/tasks/lighthouse-motion.md)，版本为 `9b6e0cf`。双端验收、CI 和生产镜像摘要见任务卡。

`6356cb2` 已上线 [统一底部发布入口](.harness/tasks/bottom-publish-action.md)。文章和笔记选时间后从底部确认定时发布，清除时间可恢复立即发布。

`cbfcc22` 已上线 [优化日期时间选择器](.harness/tasks/schedule-picker-polish.md)。文章和笔记点框外可关闭并保留选择，定时发布通过原提交按钮执行。

`c8598a8` 已上线 [对齐笔记页面宽度](.harness/tasks/notes-page-width.md)。笔记横幅、筛选和列表和归档及项目同宽，展开正文沿用阅读宽度。

`dcaa0bc` 已上线 [正文图片预览与原图](.harness/tasks/article-image-preview.md)。正文上传图优先使用清晰预览，点击打开原图。

`1e9acd3` 已上线 [首页最近文章缩略图](.harness/tasks/home-thumbnails.md)。最近文章和归档共用视口延迟加载，文章正文使用原图。

`b7c5a49` 已上线 [归档缩略图与延迟加载](.harness/tasks/archive-thumbnails.md)。归档在封面进入视口时请求小图，上传缩略图沿用发布权限。镜像摘要、CI 和公网复测记录见任务卡。

`f6360d2` 已上线 [封面构图](.harness/tasks/cover-layouts.md)。DeepSeek 和手动预览均可选七种版式。

`144f969` 已上线 [封面正文分析](.harness/tasks/cover-body.md)。DeepSeek 使用当前正文或长文摘录，点击生成前显示发送范围。

`66aa3fc` 已上线 [归档配图](.harness/tasks/unique-covers.md)。线上 10 篇文章封面各不相同。

`82ededf` 已上线 [归档封面](.harness/tasks/archive-covers.md)。归档缩略图与首页共用配图逻辑。

`49c75f1` 已上线 [栏目插画](.harness/tasks/section-scenes.md)。四个栏目共用后台风景配置。

`ae8ea0a` 已上线 [首页风景管理](.harness/tasks/scene-settings.md)。移除前台风景设置，改在站点设置中保存。

`dadb66a` 已上线 [四季灯塔](.harness/tasks/seasons.md)。首页插画按访客设备时间切换，右下角可单独选择季节与昼夜。

`0baf3bd` 已上线 [首页备用配图](.harness/tasks/home-fallback.md)。无封面时按主题补图，列表保持对齐。

`ffad0ff` 已上线 [首页无图文章排版修复](.harness/tasks/no-cover.md)。

`3f5d3c9` 已上线 [文章封面模板](.harness/tasks/cover-templates.md)。支持手动调整插画、版式与配色。

`37c9b1f` 已上线 [DeepSeek 密钥加密保存](.harness/tasks/key-storage.md)。生产重新登录后可继续使用，旧会话密钥需重新保存一次。

`9f11f34` 已上线 [AI 封面设计](.harness/tasks/ai-cover.md)。站点设置可填写本次登录的 DeepSeek 密钥，文章编辑器可预览并应用模板封面。真实付费请求未验证。

`2d19d79` 已上线 [文章封面上传](.harness/tasks/post-cover.md)。文章标题下可上传、更换、移除封面并编辑替代文字，未指定时展示首页自动配图候选。

`6b0394c` 已上线 [首页文章配图](.harness/tasks/story-covers.md)。优先作者封面，无图按标题与摘要匹配本地配图，未命中或加载失败时仅显示文字。

`94359cb` 已上线 [一体式日期时间选择](.harness/tasks/schedule-columns.md)。文章和笔记在日历右侧选择时分，完成后仍需单独提交定时发布。

`200e6c9` 已上线 [全站界面复查](.harness/tasks/site-audit.md)。调整关于、登录、项目入口、搜索、404，以及窄屏写作台导航、统计、内容列表和编辑工具。

`489abbb` 已上线 [代码语言菜单](.harness/tasks/code-language.md)。文档编辑时从代码块左上角切换自动识别、指定语言和纯文本。

`db81a1e` 已上线 [代码块识别与高亮](.harness/tasks/code-colors.md)。Markdown 语言标记优先，行号和颜色仅用于显示。

`244ca67` 已上线 [阅读、评论与设置](.harness/tasks/reader-settings.md)。文章页新增讨论直达和阅读时长，评论提示分离，站点设置按页面分组并实时预览。

`223fbf2` 已上线 [海岸首页与写作台](.harness/tasks/coast-studio.md)。首页按昼夜主题显示插画，后台总览支持续写草稿、查看待发内容和快速写笔记。

`8ba5b99` 已上线 [全站界面优化](.harness/tasks/ui-polish.md)（Codex）：首页无介绍卡时使用整行，调整导航、文章列表、笔记展开与长文排版，优化登录、后台导航和管理列表。仅调整展示，沿用现有主题与发布操作。

`7a2bfca` 已上线笔记发布状态只读、明确的发布与撤回入口。发布、撤回和公开可见性通过 Chrome 回归，生产健康检查通过。详见 [笔记发布任务卡](.harness/tasks/note-publish-actions.md)。

`550d42d` 已上线写作台列表、表单和排期控件优化。Gemini 实现，Codex 验收与部署。375px 浏览器回归和生产健康检查通过，详见 [PR #8 任务卡](.harness/tasks/pr-8-gemini-admin-polish.md)。

`fad90a4` 已上线正文图片上传反馈与失败重试，验证见 [任务卡](.harness/tasks/issue-3-editor-image-upload.md)。生产镜像摘要 `sha256:4e27b7d739cf10f7176deb5afb2771d4b00707f633c314249010ba3e44529e`。

当前任务的状态、验证证据和下一步维护在 [Harness 当前任务](.harness/CURRENT.md)。本文件保留历史变更与已记录的部署基线。

`41e6c7c` 的写作台固定返回栏已通过 GitHub Actions 并部署。容器健康，公开内容入口可用，容器内已核对返回栏脚本和粘性定位样式。镜像摘要为 `sha256:7feee8a03d323e360f2f81b4feb64068eab22cf5c64ef1010eb9b31854c3560c`。

`d99333c` 的删除块定位修复已通过 GitHub Actions 并部署。镜像摘要为 `sha256:b7ad53b0aa23c81afbd78e40ab91091cdeb6750f951be0f8fe3c4ace36014aa8`。容器健康，公开内容入口可用，未登录后台内容接口返回 401，容器内 `admin.js` 的 SHA-256 与本地验证版本一致。

`dbfe761` 的镜像已由 GitHub Actions 构建验证并部署，摘要为 `sha256:a5324f3e26a4f1a296f31cf682657804e095e672121d456b362651afa779e34c`。容器健康，服务器回环入口返回新版回复和筛选资源，未登录的后台内容接口仍返回 401。实际提交回复只在隔离预览验证。

个人博客处于本地内容管理阶段。`/admin` 登录后可管理文章、笔记、项目和站点设置，前台只呈现已发布内容，首次运行载入原来的样稿。

SQLite 版首次启动会导入旧的 `blog-data.json`。正文粘贴和封面上传的图片存放在数据目录的 `uploads/`。在隔离目录验证了旧数据导入、图片草稿权限、发布和撤回、重启后数据保留，以及 Chrome 的正文图片粘贴和自动保存。

`407260b` 已通过 GitHub Actions 构建并部署。升级前备份了旧 JSON，线上 SQLite 完整性检查通过，原有 10 篇文章、9 条笔记和 6 个项目的标识均已导入。容器健康检查、公开内容接口和未登录上传权限检查通过。

## 变更记录

- 写作台编辑页的返回按钮单独吸顶，编辑器浮层避让返回栏。Chrome 隔离预览验证了桌面、375px 视口和键盘返回。

- 写作台删除正文块后恢复删除前的滚动位置，光标落在附近的正文块。Chrome 隔离预览验证底部表格删除与撤销，见 [Harness 当前任务](.harness/CURRENT.md)。

- 写作台列表改用可见、支持方向键的发布状态筛选。评论可在原评论下方回复，取消时保留会话内草稿。Chrome 隔离验证见 [Harness 当前任务](.harness/CURRENT.md)。

- 关于页页首改用独立的第一人称简介，首页继续读取站点设置的介绍。本地 Node.js 检查了内联脚本语法及两处文案的绑定。此次未重新部署。

- 控件巡检使用 Impeccable 与 unslop。调整共享控件热区、前台搜索无结果状态、主题按钮、写作台编辑器焦点和手机端保存栏。Chrome 隔离预览验证了后台五个栏目、窄屏新建文章，以及前台搜索清空和键盘打开文章。此次改动保存在本地工作区。

| 版本 | 修改文件 | 原因与结果 |
| --- | --- | --- |
| 首版 · `78bc879` | `index.html` | 验证个人开发和 AI 体验的内容方向，提供首页、归档、正文、搜索与主题切换。 |
| 第二版 · `1ad2922` / `c6a693b` | `index.html`、`start-preview.bat` | 参考 Lin.ai 的文章、笔记和项目结构，加入长文目录、阅读进度、样例表格与本地写作台，在 Windows 上提供 HTTP 预览。 |
| 白底版 · `f6da29a` / `9816d89` | `index.html`、`AGENTS.md`、`PROJECT_HANDOFF.md`、`FEATURE_MAP.md`、`README.md` | 首页改用中性色和一个蓝色强调色，改进搜索键盘操作、归档筛选和目录跳转。建立开发、交接和代码索引。 |
| 登录版 · `1fe1399` | `index.html`、`styles.css`、`server.py`、`studio.html`、`start-preview.bat` 和项目文档 | 从公开导航移除写作台，由 `/admin` 校验登录。 |
| 内容管理版 · `e2e571a` | `admin.js`、`content_store.py`、`content.js`、`markdown.js`、`.gitignore` 及前后台页面、样式和文档 | 增加内容管理、站点设置和本地存储。文章编辑支持块、Markdown 源码、预览和导出。 |
| 文档编辑版 · `f9a31ea` | `admin.js`、`markdown.js`、`styles.css` 及使用和交接文档 | 改为连续文档编辑，富文本粘贴保留常见结构，发布元数据收进可展开设置。 |
| 块操作版 · `deba35b` | `admin.js`、`markdown.js`、`styles.css` 及使用和交接文档 | 正文悬停显示手柄，移到手柄展开菜单。块菜单保留文字选区，正文和单个列表项可原地转成代码块。 |
| 撤销版 · `733364d` | `admin.js` 和项目文档 | 将输入、粘贴和块操作合并到同一份撤销历史，恢复历史状态时同步恢复文字选区。 |
| 发布与评论版 · `a7111a9` | `admin.js`、`content_store.py`、`server.py`、`index.html`、`styles.css` 和项目文档 | 文章行内编辑、发布与草稿版本分离、显式撤回，以及服务端持久化的文章评论和回复。 |
| 栏目刷新版 · `3bc2f2c` | `admin.js` 和项目文档 | 后台栏目写入地址片段，刷新后恢复当前栏目。 |
| 草稿保留版 · `1a99e1e` | `admin.js` 和项目文档 | 保存文章草稿后保留编辑页和编辑器状态，首次保存获得的文章 ID 用于后续保存和发布。 |
| UI 与自动保存版 · `76aa621` | `admin.js`、`index.html`、`styles.css`、`content_store.py` 和项目文档 | 文章停笔后自动保存草稿，标题下反馈结果。统一首页、归档、正文和管理列表的留白与层级，增加评论数和目录入口，重排留言表单及回复。 |
| 样例内容版 · `1853c0b` | `assets/`、`content.js`、`index.html`、`styles.css`、`server.py` 和项目文档 | 为样稿增加两张原创封面和三篇文章的八条标记为示例的评论，包含楼中回复。已有的本地预览按评论 ID 补入示例。 |
| 关于页与阅读导航 | `index.html`、`styles.css` 和项目文档 | 关于页展示作者介绍、GitHub 与推荐阅读。文章顶部的「返回」恢复来源页面及搜索，直接打开文章时回到归档。 |
| 站点标志 | `assets/itfetter-icon.svg`、`index.html`、`server.py`、`styles.css` 和项目文档 | 采用蓝底白字的 `i>`，前台与后台共用同一标签图标和页眉标志。 |
| 文章固定返回 | `index.html`、`styles.css` 和项目文档 | 返回链接随顶部导航固定，目录跳转为增加的高度预留空间。Chrome 已核对桌面和窄屏定位及返回首页。 |
| 内容与栏目补充 | `index.html`、`styles.css`、`markdown.js`、`admin.js`、`content_store.py`、`content.js`、`server.py`、`assets/` 和项目文档 | 笔记可按类别筛选、展开与直达，项目有独立详情和关联文章，站内搜索覆盖三类内容。初始内容增至 10 篇文章、9 条笔记、6 个项目和 18 条示例评论，新增两张配图和多处可复制代码。 |
| 写作台交互 | `studio.html`、`admin.js`、`styles.css`、`markdown.js` 和项目文档 | 用站内弹窗确认撤回，管理列表呈现浏览、评论和点赞。块菜单避让屏幕边缘，选中文字出现加粗、斜体、删除线和行内代码工具。 |

## 预览与部署

- 本地入口 `http://127.0.0.1:8081/`，由 `start-preview.bat` 复现。独立的 Lin.ai 参考站可能在本机的 `8080` 端口。
- 源码在 `itfetter/itfetter-blog` 的 `main`。GitHub Actions 构建、验证并发布公开 GHCR 镜像。Compose 实例使用独立的持久化目录和生产密码文件。
- 容器提供同源文章、评论和后台接口。部署配置默认在服务器上监听 `127.0.0.1:3101`，由管理员另行配置 HTTPS 反向代理和域名。
- 写作台仅用于本地预览。会话保存在服务进程，重启后需重新登录。
- 评论需要同源的 Python 接口。静态导出包含当时的评论计数。

## 已知问题与风险

- 后台数据保存在 `blog.sqlite3`，上传的图片放在同目录的 `uploads/`。迁移实例前备份整个数据目录。旧版浏览器草稿仍按地址保存，可从新建文章带入。
- Markdown 覆盖标题、段落、列表、引用、围栏代码、加粗、行内代码和表格。高亮块使用 `> [!NOTE]`，文字配色使用本站支持的 `data-ink`、`data-highlight` 范围标记。其他 Markdown 工具可能使用不同的显示方式。
- 正式文章、作者资料、项目状态和部署方式待确认。发布前替换样稿和示例数据。

## 本轮验证

- Chrome 使用隔离数据和延迟响应验证站点设置、草稿、发布更新、撤回、笔记及项目保存。核对发布确认与 Esc 取消、删除取消、保留 Markdown 编辑模式和列表筛选，以及项目保存失败后原地重试。窄屏检查操作栏可见且页面无横向溢出。
- 使用隔离数据与生产模式验证后台改密，覆盖六位新密码、错误当前密码、确认不一致、旧会话失效、密码哈希无法通过 HTTP 读取以及重启后新密码仍可登录。
- GitHub Actions 成功构建并发布公开镜像。服务器从 GHCR 下载同一版本，校验索引、平台清单和分层摘要后导入 Docker，并复核镜像 ID。验证了容器健康、服务器回环监听、数据目录可写、首页与评论接口、独立的生产管理员登录，以及数据文件和密码文件的 HTTP 路径返回 404。域名反代由管理员配置。
- Chrome 核对阅读页居中的双栏布局、正文与固定返回的对齐、键盘跳转章节和滚动时的目录高亮。在 390 像素窗口核对折叠目录、章节定位和页面无横向溢出，并从首页置顶文章验证返回首页。
- Chrome 使用隔离数据验证高亮块、文字前景与背景色、恢复默认及撤销。在尺寸网格用方向键选择四行五列并插入，用表格边缘圆点新增、删除及撤销指定行列，核对表头上方插入和删除表头后的内容。对照预览和公开文章中的表格尺寸、高亮块与配色。窄屏检查了表格内横向滚动、行列菜单和尺寸网格的边界。

- 已将旧样稿的前台专用表格迁入正文，封面也改为前后台共用的文章字段。Chrome 用隔离数据验证已有表格、插入、输入、Tab 换格、加行加列、Markdown 往返、草稿隔离与发布。窄屏模拟验证宽表格只在表格区域内滚动。

- Chrome 使用独立数据核对文章的三项计数、取消及确认撤回、桌面和窄屏的块菜单位置、斜体转 Markdown、选区浮层位置与行内代码撤销。
- 文章浏览与点赞接入前台和本地数据。使用独立数据验证两个匿名浏览器分别计数、重复浏览和点赞去重、取消及公开汇总。Chrome 实测刷新保持点赞、归档同步与窄屏布局。

- Chrome 核对笔记筛选、键盘展开、搜索直达、复制按钮、项目详情与关联文章返回、两张配图和区分层级的示例回复。模拟窄屏检查笔记及项目页面。使用真实内容保存函数检查项目与笔记详情的往返。
- Chrome 实测关于页、首页、主题归档、项目和搜索入口的返回，以及目录跳转、刷新和直达链接的回退。模拟窄屏检查关于页没有横向溢出。
- 在 8081 的 Chrome 页面查看首页和两篇正文的封面，通过归档与正文目录核对评论计数、示例标签和缩进回复。
- Chrome 使用独立数据验证新建文章连续自动保存仍更新同一条记录，已发布文章自动生成独立草稿并在列表标记，前台仍显示原版本。
- Chrome 验证评论快捷键、行内代码、缩进回复、目录跳转，以及归档刷新后仍显示真实评论数。浏览器窄屏模拟检查首页、归档和讨论区无横向溢出。未写入实际博客内容。
- 使用已有 Node.js 和 Python 检查编辑脚本、前台内联脚本和内容存储模块的语法。
- Chrome 使用独立测试数据验证新文章保存后保留 Markdown 模式和正文，继续编写后再次保存仅更新原草稿。已发布文章保存草稿后也继续显示编辑页和发布更新按钮。
- Chrome 实测文章、笔记、站点设置和项目切换后刷新，仍恢复到原栏目。
- 使用独立的临时数据通过真实 HTTP 验证已发布版本与草稿隔离、发布更新、撤回、评论回复和校验。Chrome 验证了行内编辑、编辑页的两个发布动作和公开评论表单。未向实际博客写入测试内容。
- Chrome 验证代码块转换后 `Ctrl+Z` 恢复正文及选区，`Ctrl+Shift+Z` 和 `Ctrl+Y` 重做。连续撤销覆盖块移动、文字输入和格式转换，也验证了两次多段粘贴分别撤销，以及新输入清除旧重做记录。测试内容未保存。
- Chrome 验证正文和手柄的两段悬停，以及打开菜单和转换后仍保留原文字选区。列表中间项转为代码后，前后列表仍保留，Markdown 中的后续编号仍从 `3.` 开始。测试内容未保存。
- 只读检查飞书标签页的正文结构。Chrome 通过实际剪贴板操作验证标准 HTML 富文本、按飞书 DOM 结构构造的样例和纯文本粘贴，覆盖全选替换、光标中间插入、撤销重做，以及 Markdown 中的标题、列表、代码围栏和行内代码。
- Chrome 确认已有文章进入连续文档编辑。测试内容留在临时表单内，未保存进博客。独立的内容发布流程在内容管理版已通过真实 HTTP 验证。
- 本轮没有验证带图片、表格或多栏布局的导入，也没有执行手机实机或公网部署验证。

## 待办和下一步

用第一篇真实 AI 工具体验或个人项目复盘验证写作、发文和静态导出，再确定公网部署和是否需要 RSS。持续检查触屏、窄屏和键盘路径。
