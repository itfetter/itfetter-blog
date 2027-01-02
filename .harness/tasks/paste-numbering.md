# 粘贴外层序号恢复

## 返修已上线
[PR #144](https://github.com/itfetter/itfetter-blog/pull/144) 已上线 495ff3d681ee89302233f84367c49f665119a416。[PR](https://github.com/itfetter/itfetter-blog/actions/runs/53283188279)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/53283267226)、[镜像](https://github.com/itfetter/itfetter-blog/actions/runs/53283267146)通过。容器健康，首页与后台可达，公网及容器 markdown.js SHA256 与提交一致。未写生产内容，待源应用验收。
用户提供 Ventoy 四步 Markdown，配合模拟 ul 富文本，原版识别 0 个编号。去空白无法消除链接地址、加粗、代码标记和空格实体，现按 Markdown 可见文字匹配。Chrome 隔离后台文章和笔记粘贴，1280×930、375×930 和 375×1120 截图目视，首轮手机滚动位置未露出首项，调整截图位置复查，1–4、两个子项、链接和粗体正常，无横溢。七组转换测试和 JS 语法通过。未获取源应用 HTML，未使用真机。

## 初版

Codex 初版已上线，用户反馈仍丢编号。返修验收含 Markdown 链接、加粗、代码和空格实体的四步列表。。文章与笔记共用 clipboardBlocks。按富文本、纯文本编号与层级匹配，保护真正的无序列表。验收双端编辑、预览和隔离发布，CI 后部署。

原先只对无父列表的 li 尝试按位置恢复，外层 ul 丢序号。改用纯文本逐项正文匹配及显式样式。隔离 Chrome 1280×850、375×850 手机模拟，HTML 外层 ul 加纯文本编号修前复现失败，修后文章和笔记粘贴、Tab 往返、Markdown 往返、预览和隔离发布均通过。普通圆点、无关标题、decimal、data-list、扁平缩进和起始 5 通过。双端编辑、预览和前台阅读共 12 图目视，外层 1–4、第三步子项缩进，无横溢。未用真机或原始剪贴板。

[PR #142](https://github.com/itfetter/itfetter-blog/pull/142) 已上线 777e5b6eaf08daa4ad877917309c1fda31a4a2be。[PR 检查](https://github.com/itfetter/itfetter-blog/actions/runs/52721066425)、[主线](https://github.com/itfetter/itfetter-blog/actions/runs/52721193986)、[构建](https://github.com/itfetter/itfetter-blog/actions/runs/52721193985)通过。容器健康，首页、后台、markdown.js 可达，三文件 SHA256 与提交一致，未写生产内容，待用户验收。
