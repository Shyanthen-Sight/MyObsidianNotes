---
title: 01 Git作为客户端
tags: [Git, 读书总结, 互操作]
book: Pro Git (2nd Edition)
chapter: 9
section: 01
doc_snapshot: Git v2.55.0 (2026-12-25 核对)
---

# 01 · Git作为客户端

> [!quote] 一句话核心
> 在还不能立刻弃用 SVN / Perforce 的团队里，Git 可以当"超级客户端"：本地用 Git 分支与提交，再把改动桥接回旧服务器。

[[书籍阅读/Pro Git/第9章 Git与其他系统/00-第9章导读.md|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/Pro Git/第9章 Git与其他系统/02-迁移到Git.md|02 迁移到Git]]

---

## 🔁 git svn

```bash
git svn clone https://svn.example.com/repo/trunk my-repo
cd my-repo
git svn rebase       # 相当于 pull：从 SVN 取更新并变基
git svn dcommit      # 相当于 push：把本地 Git 提交转成 SVN 修订
```

| 操作 | Git 原生 | git svn |
| :--- | :--- | :--- |
| 取更新 | `git pull` | `git svn rebase` |
| 推送 | `git push` | `git svn dcommit` |
| 分支 | 廉价本地分支 | SVN 目录拷贝，昂贵 |

> [!warning] 桥接的代价
> - `dcommit` 会重写提交信息附带 `git-svn-id`，提交哈希随之改变，**不要对已 dcommit 的提交再 rebase**。
> - SVN 没有真正的合并跟踪，长期双向桥接容易乱；它更适合"过渡期本地提速"，不是长期方案。

## 🦊 Perforce + Git Fusion

![[书籍阅读/Pro Git/第9章 Git与其他系统/img/图9-1-Git Fusion虚拟机启动界面.webp|460]]

*图 9.1　Git Fusion虚拟机启动界面（原书插图）*

*Git Fusion 虚拟机启动界面：在 Perforce 服务端提供 Git 协议接口。*

![[书籍阅读/Pro Git/第9章 Git与其他系统/img/图9-2-推送生成的Perforce修订图.webp|460]]

*图 9.2　推送生成的Perforce修订图（原书插图）*

*从 Git 推送后在 Perforce 中生成的修订图——Git 的分支/提交被映射为 Perforce 的改动列表。*

| 方案 | 原理 | 适用 |
| :--- | :--- | :--- |
| `git svn` | 客户端桥接 SVN | 存量 SVN 仓库过渡 |
| Git Fusion | 服务端映射 Perforce ↔ Git | Perforce 团队想用 Git 客户端 |
| git-p4 | 客户端桥接 Perforce | 轻量本地集成 |

**🧠 自测（2 题）**

1. `git svn rebase` 与 `git svn dcommit` 各自对应什么操作？
2. 为什么不建议对已 `dcommit` 的提交重新变基？

> [!quote]- 参考答案
> 1. rebase 对应从 SVN 拉取更新并变基本地提交；dcommit 把本地 Git 提交逐个转成 SVN 提交推送上去。
> 2. dcommit 会改写提交（附加 git-svn-id 等元数据），再变基会造成 SVN 与 Git 历史不一致与重复提交。

🔗 **相关**：[[书籍阅读/Pro Git/第9章 Git与其他系统/02-迁移到Git|02 迁移到 Git]] ｜ [[书籍阅读/Pro Git/第3章 Git分支/05-变基与合并之争|3-05 变基与合并之争]]

⬅️ [[书籍阅读/Pro Git/第9章 Git与其他系统/00-第9章导读.md|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/Pro Git/第9章 Git与其他系统/02-迁移到Git.md|02 迁移到Git]] ➡️
