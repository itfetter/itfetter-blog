# 删除正文块后的滚动位置

已上线 · [d99333c](https://github.com/itfetter/itfetter-blog/commit/d99333c97d2c51c9a3db7e39537a1f122026fc16)

## 范围与约定

删除正文块后恢复视口，焦点留在附近可编辑块。

涉及 `admin.js`。

## 当时的验证与发布

`node --check admin.js` 通过。Chrome 隔离预览中，从长样稿底部删除表格，视口仍在新的页面底部，光标回到相邻段落，Ctrl+Z 恢复表格。测试未写入线上内容。

[旧索引](https://github.com/itfetter/itfetter-blog/blob/fb660f1f9759897fb9f2cb17d8a943773884dfdf/.harness/CURRENT.md#删除正文块后的滚动位置) · [上线记录](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L248)

## 接手提示

回归时在长文底部删除表格，再撤销。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
