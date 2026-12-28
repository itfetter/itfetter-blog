# 后台筛选和评论行内回复

已上线 · [dbfe761](https://github.com/itfetter/itfetter-blog/commit/dbfe7615ded046fc971c4ce1570f23c94705e329)

## 范围与约定

列表状态筛选支持方向键，评论在原评论下回复。

涉及 `admin.js`、`index.html`、`styles.css`。

## 当时的验证与发布

Chrome 隔离预览在 375px 视口检查了三类筛选的方向键、无匹配和清除，以及评论就地回复、Esc 取消、草稿恢复和 Ctrl+Enter 发布。页面无整体横向溢出。Node.js 语法检查通过。

[旧索引](https://github.com/itfetter/itfetter-blog/blob/fb660f1f9759897fb9f2cb17d8a943773884dfdf/.harness/CURRENT.md#后台筛选和评论行内回复) · [上线记录](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L250)

## 接手提示

注意 Esc 取消、回复草稿恢复及 Ctrl+Enter 发布。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
