# 拼音首字母

已上线 · [2eb5966](https://github.com/itfetter/itfetter-blog/commit/2eb59668fd42f728a94f6a6c8eb94170c94948ac)

## 范围与约定

标题和分类按原字匹配拼音首字母、全拼及中文混输，直接匹配优先。

涉及 `search.js`。

## 当时的验证与发布

双端已验，生产脚本已核对。Chrome 1280 桌面、375 手机触屏模拟均检查 kbsj、KBSJ、卡巴sj、kabasj启动盘、qdp、dl 和全拼，目视确认原文高亮，未用真机。

[PR #106](https://github.com/itfetter/itfetter-blog/pull/106) · [验证](https://github.com/itfetter/itfetter-blog/actions/runs/51716713476) · [构建](https://github.com/itfetter/itfetter-blog/actions/runs/51716713482)

[交接原文与验收边界](https://github.com/itfetter/itfetter-blog/blob/c25625c8ec5e2fdd5612aae41da6a99083d0242c/PROJECT_HANDOFF.md#L71-L73)

## 接手提示

检查 kbsj 的原文高亮，避免将正文误纳入拼音索引。

[补录索引](../ARCHIVE.md) · [验证入口](../VERIFY.md)
