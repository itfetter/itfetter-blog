# Issue #3 · 写作台正文图片上传体验

- 状态：待验证。Gemini 负责前端实现，GPT 负责审查、联调、合并和部署。
- 需求与验收见 [GitHub Issue #3](https://github.com/itfetter/itfetter-blog/issues/3)。实现见 [PR #5](https://github.com/itfetter/itfetter-blog/pull/5)。
- 本轮沿用已交接的 `gemini/editor-image-upload` 分支。后续串行任务可复用 `gemini/frontend`。
- 范围为文章与笔记共用的正文编辑器。保留现有文件选择、粘贴和 Markdown 预览，使用现有 `POST /admin/media`。接口成功返回 HTTP 201 和 `{"url":"/media/…"}`。

## 验证与结果

- 基线：仓库已有 [Chrome 回归](../../.github/tests/blog_browser.cjs)，覆盖文章上传失败后重试、图片预览和草稿重开。
- 首轮云端检查通过：[Verify blog](https://github.com/itfetter/itfetter-blog/actions/runs/47643490523) 覆盖 HTTP 与 Chrome，含批量部分失败、只重试失败文件、重复操作反馈、笔记粘贴及重开、375px 布局。最终提交检查待补。
- 下一步：GPT 核对最终 CI、合并并记录部署结果。
