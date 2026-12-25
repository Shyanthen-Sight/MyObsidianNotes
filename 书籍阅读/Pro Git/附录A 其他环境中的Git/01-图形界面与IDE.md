---
title: 01 图形界面与IDE
tags: [Git, 读书总结, GUI]
book: Pro Git (2nd Edition)
chapter: A
section: 01
doc_snapshot: Git v2.55.0 (2026-12-25 核对)
---

# 01 · 图形界面与IDE

> [!quote] 一句话核心
> GUI 与 IDE 集成只是把上层命令可视化，底层仍是同一个 `.git`；按"看历史 / 做提交 / 解冲突"挑工具，命令行与 GUI 混用最高效。

[[书籍阅读/Pro Git/附录A 其他环境中的Git/00-附录A导读.md|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/Pro Git/附录A 其他环境中的Git/02-Shell与PowerShell.md|02 Shell与PowerShell]]

---

## 🖥️ 独立图形工具

![[书籍阅读/Pro Git/附录A 其他环境中的Git/img/图A-1-gitk历史查看器.webp|460]]

*图 A.1　gitk历史查看器（原书插图）*

*gitk：经典的历史图谱查看器，适合看清分支分叉与合并拓扑。*

![[书籍阅读/Pro Git/附录A 其他环境中的Git/img/图A-2-git-gui提交工具.webp|460]]

*图 A.2　gui提交工具（原书插图）*

*git-gui：老牌提交工具，可逐文件/逐块暂存并填写提交信息。*

![[书籍阅读/Pro Git/附录A 其他环境中的Git/img/图A-3-macOS版GitHub客户端.webp|460]]

*图 A.3　macOS版GitHub客户端（原书插图）* ![[书籍阅读/Pro Git/附录A 其他环境中的Git/img/图A-4-Windows版GitHub客户端.webp|460]]

*图 A.4　Windows版GitHub客户端（原书插图）* ![[书籍阅读/Pro Git/附录A 其他环境中的Git/img/图A-5-macOS上的创建分支按钮.webp|460]]

*图 A.5　macOS上的创建分支按钮（原书插图）* ![[书籍阅读/Pro Git/附录A 其他环境中的Git/img/图A-6-Windows上创建分支.webp|460]]

*图 A.6　Windows上创建分支（原书插图）*

*GitHub Desktop（原 GitHub for Mac/Windows）：图形化建分支、提交、同步与开 PR，适合入门与日常轻量操作。*

> [!info] 名称变更
> 原书的 "GitHub for macOS / Windows" 现已合并更名为 **GitHub Desktop**，跨平台统一界面。

## 🧩 IDE 集成

![[书籍阅读/Pro Git/附录A 其他环境中的Git/img/图A-7-JetBrains IDE的版本控制窗口.webp|460]]

*图 A.7　JetBrains IDE的版本控制窗口（原书插图）*

*JetBrains 系（IntelliJ / PyCharm / WebStorm 等）的 Version Control 工具窗口：提交、对比、合并、Cherry-Pick 一站完成。*

| 环境 | 入口 |
| :--- | :--- |
| VS Code | 源代码管理视图 + GitLens 扩展 |
| JetBrains | Version Control 工具窗口 |
| Visual Studio | Git 菜单 / Git Changes 窗口 |
| Sublime Text | GitSavvy 等插件 |

> [!tip] 混用原则
> GUI 看 diff 与历史更直观，命令行处理 rebase/钩子/批量操作更精确；同一个仓库里随时切换，不会互相破坏。

**🧠 自测（2 题）**

1. GUI 工具与命令行操作的是同一份数据吗？
2. 什么场景仍建议回到命令行？

> [!quote]- 参考答案
> 1. 是，都读写同一个 `.git` 目录与对象库。
> 2. 复杂 rebase、交互式历史整理、CI 脚本、钩子调试以及 GUI 未暴露的高级选项。

🔗 **相关**：[[书籍阅读/Pro Git/第1章 起步/04-命令行与获取帮助|1-04 命令行与帮助]]

⬅️ [[书籍阅读/Pro Git/附录A 其他环境中的Git/00-附录A导读.md|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/Pro Git/附录A 其他环境中的Git/02-Shell与PowerShell.md|02 Shell与PowerShell]] ➡️
