---
title: 01 获取Git仓库
tags: [Git, 读书总结, 仓库]
book: Pro Git (2nd Edition)
chapter: 2
section: 01
doc_snapshot: Git v2.55.0 (2026-12-25 核对)
---

# 01 · 获取Git仓库

> [!quote] 一句话核心
> 获取仓库只有两条路：在现有目录 `git init` 初始化，或 `git clone` 复制一个已有仓库（自带完整历史与远程配置）。

[[书籍阅读/Pro Git/第2章 Git基础/00-第2章导读.md|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/Pro Git/第2章 Git基础/02-记录变更与文件生命周期.md|02 记录变更与文件生命周期]]

---

## 🌱 初始化新仓库

```bash
cd my-project
git init
git add .
git commit -m "Initial commit"
```

`git init` 只创建 `.git/` 骨架，不会动你的文件；文件此时都是 **untracked**，需要 `git add` 才会进入暂存区。

## 📥 克隆已有仓库

```bash
git clone https://github.com/user/repo.git
git clone https://github.com/user/repo.git my-dir   # 指定目录名
git clone -b develop https://...                    # 检出指定分支
```

clone 默认做了三件事：下载全部对象、创建本地 `main/master` 分支、把源地址登记为远程 `origin` 并设置跟踪关系。

| 对比 | `git init` | `git clone` |
| :--- | :--- | :--- |
| 起点 | 空仓库 / 已有文件 | 已有仓库 |
| 历史 | 无 | 完整历史 |
| 远程 | 需手动 `git remote add` | 自动配置 origin |

> [!warning] 不要在另一个 Git 仓库里 `git init`
> 嵌套仓库极易造成混乱；如果确实要管理子项目，用 **submodule**，见 [[书籍阅读/Pro Git/第7章 Git工具/09-调试子模块与凭证|7-09]]。

**🧠 自测（2 题）**

1. `git clone` 自动帮你配置了什么远程与跟踪关系？
2. `git init` 后文件处于什么状态，如何进入版本控制？

> [!quote]- 参考答案
> 1. 源仓库登记为 `origin`，本地默认分支跟踪 `origin/<默认分支>`。
> 2. untracked；用 `git add` 加入暂存区后首次 commit 即被跟踪。

🔗 **前置**：[[书籍阅读/Pro Git/第1章 起步/02-Git是什么|1-02 Git 是什么]] ｜ **相关**：[[书籍阅读/Pro Git/第2章 Git基础/05-远程仓库协作|05 远程仓库协作]]

⬅️ [[书籍阅读/Pro Git/第2章 Git基础/00-第2章导读.md|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/Pro Git/第2章 Git基础/02-记录变更与文件生命周期.md|02 记录变更与文件生命周期]] ➡️
