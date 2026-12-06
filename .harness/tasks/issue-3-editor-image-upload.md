# Issue #3 · 写作台正文图片上传体验

- 状态：待实现。Gemini 负责前端实现，GPT 负责审查、联调、合并和部署。
- 需求与验收见 [GitHub Issue #3](https://github.com/itfetter/itfetter-blog/issues/3)。实现 PR 待补。
- 本轮沿用已交接的 `gemini/editor-image-upload` 分支。后续串行任务可复用 `gemini/frontend`。
- 范围为文章与笔记共用的正文编辑器。保留现有文件选择、粘贴和 Markdown 预览，使用现有 `POST /admin/media`。接口成功返回 HTTP 201 和 `{"url":"/media/…"}`。

## 验证与结果

- 基线：仓库已有 [Chrome 回归](../../.github/tests/blog_browser.cjs)，覆盖文章上传失败后重试、图片预览和草稿重开。
- 本轮未执行：文章与笔记的图片保存恢复、混合批次部分失败、只重试失败文件、重复操作反馈及 375px 布局。按 Issue 验收，以真实服务和隔离数据运行 Verify blog。
- 下一步：Gemini 在功能 PR 更新实际改动与自测证据，GPT 补联调与部署结果。
