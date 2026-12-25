---
title: 02 Shell与PowerShell
tags: [Git, 读书总结, 终端]
book: Pro Git (2nd Edition)
chapter: A
section: 02
doc_snapshot: Git v2.55.0 (2026-12-25 核对)
---

# 02 · Shell与PowerShell

> [!quote] 一句话核心
> Shell 的提示符自动显示当前分支与工作区状态，能显著减少"在错误分支上提交"的事故；bash/zsh/PowerShell 都有成熟方案。

[[书籍阅读/Pro Git/附录A 其他环境中的Git/00-附录A导读.md|🏠 本章导读]] ｜ 上一篇 [[书籍阅读/Pro Git/附录A 其他环境中的Git/01-图形界面与IDE.md|01 图形界面与IDE]]

---

## 🐚 bash / zsh

![[书籍阅读/Pro Git/附录A 其他环境中的Git/img/图A-8-自定义bash提示符.webp|460]]

*图 A.8　自定义bash提示符（原书插图）*

*自定义 bash 提示符：显示分支名与脏状态。*

![[书籍阅读/Pro Git/附录A 其他环境中的Git/img/图A-9-自定义zsh提示符.webp|460]]

*图 A.9　自定义zsh提示符（原书插图）* ![[书籍阅读/Pro Git/附录A 其他环境中的Git/img/图A-10-oh-my-zsh主题示例.webp|460]]

*图 A.10　zsh主题示例（原书插图）*

*自定义 zsh 提示符与 oh-my-zsh 主题（如 robbyrussell、agnoster）。*

```bash
# 在 PS1 中加入 __git_ps1（需加载 git-prompt.sh）
source /usr/share/git-core/contrib/completion/git-prompt.sh
PS1='\u@\h:\w$(__git_ps1 " (%s)")\$ '
```

## 💙 PowerShell

![[书籍阅读/Pro Git/附录A 其他环境中的Git/img/图A-11-使用Posh-git的PowerShell.webp|460]]

*图 A.11　git的PowerShell（原书插图）*

*Posh-git 在 PowerShell 提示符中显示分支、领先/落后与暂存状态，并提供 git 命令补全。*

```powershell
Install-Module posh-git -Scope CurrentUser
Import-Module posh-git
# 可选： Install-Module oh-my-posh
```

> [!warning] PowerShell 的特殊字符
> 原书侧栏提示：PowerShell 中 `^` 是转义符、`{}` 用于花括号扩展，写 `HEAD^{tree}` 或 `HEAD@{2}` 等修订语法时可能需要引号或反引号转义，例如 `git show 'HEAD^{tree}'`。

**🧠 自测（2 题）**

1. 提示符显示分支与状态有什么实际价值？
2. 在 PowerShell 里 `HEAD@{2}` 报解析错误时怎么处理？

> [!quote]- 参考答案
> 1. 时刻知道当前分支与是否有未提交改动，避免在错误分支上提交或误切分支覆盖改动。
> 2. 加引号或反引号转义，如 `git reflog 'HEAD@{2}'`；Windows 上也可直接用 Git Bash。

🔗 **相关**：[[书籍阅读/Pro Git/第7章 Git工具/01-版本选择|7-01 版本选择]]

⬅️ [[书籍阅读/Pro Git/附录A 其他环境中的Git/00-附录A导读.md|🏠 本章导读]]
