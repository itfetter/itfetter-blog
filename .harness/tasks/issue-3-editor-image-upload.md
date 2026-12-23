# Issue #3 · 写作台正文图片上传体验

## 2026-12-23 正文图片排版

`dfc074f` 已上线。原 Markdown 图片不变，调整后在图片后追加如 `{width=63% align=center}`。仅对齐时宽度为 auto。四角拖动按容器宽度保存 10% 到 100%，发布时把宽度和对齐移到查看原图链接上，避免套用两次百分比。

隔离后台 Chrome 1280 和 375 触控模拟分别拖动四角、切换三种对齐，核对同一草稿保存和本地发布后两端均为 63% 居中。[验证](https://github.com/itfetter/itfetter-blog/actions/runs/51284782780) 与[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/51284782613)通过。生产镜像 `sha256:c4c2d61900a25f1615486735b96b0132378df19af6bf547e53a22ede9afa35fa` 健康，四个前端文件哈希一致，未操作线上稿件。

## 2026-12-23 正文图片预览

`c02c133` 在文档编辑中首次点击选图，再次点击同图打开预览。按下时记录目标，避免触控选区变化打断第二次点击。监听对话框尺寸，防止滚动条出现后重置缩放。关闭后恢复图片工具栏。

隔离后台 Chrome 1280 桌面、375 和 320 触控模拟均实测上传、选中、预览、放大和关闭并检查截图。[自动验证](https://github.com/itfetter/itfetter-blog/actions/runs/51281590601) 覆盖 Esc 返回和继续编辑替代文字。[构建](https://github.com/itfetter/itfetter-blog/actions/runs/51281590560) 镜像 `sha256:75fd9f9dac6f8081d9ef1d468f4262eacc464e02b0f4a2e15192ea1d31a8ab4f` 已部署，容器健康，admin.js 和 styles.css 哈希与提交一致。未操作生产草稿。

## 原上传功能

- 状态：已完成，已上线。Gemini 负责前端实现，GPT 负责审查、联调、合并和部署。
- 需求与验收见 [GitHub Issue #3](https://github.com/itfetter/itfetter-blog/issues/3)。实现见 [PR #5](https://github.com/itfetter/itfetter-blog/pull/5)。
- 本轮沿用已交接的 `gemini/editor-image-upload` 分支。后续串行任务可复用 `gemini/frontend`。
- 范围为文章与笔记共用的正文编辑器。保留现有文件选择、粘贴和 Markdown 预览，使用现有 `POST /admin/media`。接口成功返回 HTTP 201 和 `{"url":"/media/…"}`。

## 验证与结果

- 基线：仓库已有 [Chrome 回归](../../.github/tests/blog_browser.cjs)，覆盖文章上传失败后重试、图片预览和草稿重开。
- 首轮云端检查通过：[Verify blog](https://github.com/itfetter/itfetter-blog/actions/runs/47643490523) 覆盖 HTTP 与 Chrome，含批量部分失败、只重试失败文件、重复操作反馈、笔记粘贴及重开、375px 布局。[最终 PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/47643955402) 与 [主分支检查](https://github.com/itfetter/itfetter-blog/actions/runs/47644030885) 均通过。
- 生产：`fad90a4` 已按 SHA 对应镜像部署，容器健康，首页和公开内容返回 200，未登录后台返回 401。上传和保存使用隔离环境验证。[镜像构建](https://github.com/itfetter/itfetter-blog/actions/runs/47644030824)
