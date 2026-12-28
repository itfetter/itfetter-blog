# 写作台固定返回

已上线 · [41e6c7c](https://github.com/itfetter/itfetter-blog/commit/41e6c7c2bca920e4c48bdf305b9b141789bf13f4)

## 范围与约定

长文章编辑时返回栏固定在页眉下方，浮层需避开返回栏。

涉及 `admin.js`、`styles.css`。

## 当时的验证与发布

`node --check admin.js` 通过。Chrome 隔离预览在桌面和 375px 视口滚到长文章表格，返回栏均贴在页眉下方。用 Enter 返回后，文章列表回到顶部，焦点在列表标题。

[旧索引](https://github.com/itfetter/itfetter-blog/blob/fb660f1f9759897fb9f2cb17d8a943773884dfdf/.harness/CURRENT.md#写作台固定返回) · [上线记录](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L246)

## 接手提示

键盘返回后应聚焦列表标题。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
