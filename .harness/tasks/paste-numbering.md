# 粘贴外层序号恢复

Codex 已上线。文章与笔记共用 clipboardBlocks。按富文本、纯文本编号与层级匹配，保护真正的无序列表。验收双端编辑、预览和隔离发布，CI 后部署。

原先只对无父列表的 li 尝试按位置恢复，外层 ul 丢序号。改用纯文本逐项正文匹配及显式样式。隔离 Chrome 1280×850、375×850 手机模拟，HTML 外层 ul 加纯文本编号修前复现失败，修后文章和笔记粘贴、Tab 往返、Markdown 往返、预览和隔离发布均通过。普通圆点、无关标题、decimal、data-list、扁平缩进和起始 5 通过。双端编辑、预览和前台阅读共 12 图目视，外层 1–4、第三步子项缩进，无横溢。未用真机或原始剪贴板。

[PR #142](https://github.com/itfetter/itfetter-blog/pull/142) 已上线 777e5b6eaf08daa4ad877917309c1fda31a4a2be。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/52721066425)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52721193986)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52721193985)通过。容器健康，首页、后台、markdown.js 可达，三文件 SHA256 与提交一致，未写生产内容，待用户验收。
