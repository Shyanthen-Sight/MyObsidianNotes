---
title: 01 Git配置
tags: [Git, 读书总结, 配置]
book: Pro Git (2nd Edition)
chapter: 8
section: 01
doc_snapshot: Git v2.55.0 (2026-12-25 核对)
---

# 01 · Git配置

> [!quote] 一句话核心
> `git config` 以 key=value 驱动 Git 的绝大多数行为；三级作用域、别名、includeIf 与外部工具配置，是把 Git 调成"顺手工具"的关键。

[[书籍阅读/Pro Git/第8章 自定义Git/00-第8章导读.md|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/Pro Git/第8章 自定义Git/02-Git属性.md|02 Git属性]]

---

## ⚙️ 常用配置

```bash
git config --global core.editor "code --wait"
git config --global init.defaultBranch main
git config --global pull.rebase false          # 明确合并策略，消除提示
git config --global push.default simple        # 只推当前分支到同名上游
git config --global color.ui auto
git config --global core.autocrlf input        # Linux/macOS；Windows 常用 true
git config --global alias.lg "log --oneline --graph --decorate --all"
git config --list --show-origin
```

| 作用域 | 参数 | 典型用途 |
| :--- | :--- | :--- |
| 系统 | `--system` | 全机器统一策略 |
| 用户 | `--global` | 个人编辑器、别名、身份 |
| 仓库 | `--local` | 项目专属，如 `pull.rebase` |

## 📂 按目录切换配置（现代补充）

```gitconfig
[includeIf "gitdir:~/work/"]
    path = ~/.gitconfig-work
[includeIf "gitdir:~/personal/"]
    path = ~/.gitconfig-personal
```

这样公司仓库自动用公司邮箱、个人项目用私人邮箱，不必每次手动 `git config user.email`。

## 🔧 外部差异/合并工具

```bash
git config --global diff.tool vscode
git config --global difftool.vscode.cmd "code --wait --diff $LOCAL $REMOTE"
git difftool                 # 图形化逐个查看差异
git mergetool                # 图形化解决冲突
```

> [!tip] 查看某一项的含义
> `git help config` 是配置字典，按关键词搜索即可；不要凭记忆乱设 `core.autocrlf` 等跨平台选项。

**🧠 自测（2 题）**

1. 三级配置的优先级顺序是什么？
2. 如何按目录自动切换 user.name / user.email？

> [!quote]- 参考答案
> 1. local > global > system。
> 2. 用 `includeIf "gitdir:<路径>"` 引入不同的配置文件。

🔗 **前置**：[[书籍阅读/Pro Git/第1章 起步/03-安装与初次配置|1-03 安装与初次配置]] ｜ **相关**：[[书籍阅读/Pro Git/第8章 自定义Git/02-Git属性|02 Git 属性]]

⬅️ [[书籍阅读/Pro Git/第8章 自定义Git/00-第8章导读.md|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/Pro Git/第8章 自定义Git/02-Git属性.md|02 Git属性]] ➡️
