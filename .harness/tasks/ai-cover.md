# AI 封面设计

Codex · 2026-12-13

- 后台站点设置单独保存 DeepSeek API Key，仅保留在登录会话内存，退出、修改密码或服务重启清除，可回退到只读挂载 /run/secrets/deepseek-api-key。POST /admin/cover 限已登录 JSON 请求，status、save（key）、remove 仅返回 configured 和 source，generate 使用 provider=template、title、summary、hint，返回 kind 和 design，失败返回 error。密钥在生成时验证。
- COVER_PROVIDERS 为后续绘图服务预留入口，当前仅实现模板。DeepSeek 只决定标签、图案和配色，浏览器以 SVG 路径和 Canvas 绘图，确认后复用媒体上传。关闭无写入。无密钥也可使用本地模板。
- 本地 HTTP 隔离和模型响应样例通过。Chrome 检查 1280×920 浅色、375×820 深色站点设置、封面按钮、预览和无密钥失败状态，未见遮挡。未请求付费服务。待云端验证上线。
