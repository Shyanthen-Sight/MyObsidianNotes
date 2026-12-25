---
title: 01 分支本质与HEAD
tags: [Git, 读书总结, 分支]
book: Pro Git (2nd Edition)
chapter: 3
section: 01
doc_snapshot: Git v2.55.0 (2026-12-25 核对)
---

# 01 · 分支本质与HEAD

> [!quote] 一句话核心
> 分支只是**指向某个提交的可变指针**，HEAD 指向当前所在分支；因此创建/切换分支几乎瞬时完成，与拷目录完全不是一回事。

[[书籍阅读/Pro Git/第3章 Git分支/00-第3章导读.md|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/Pro Git/第3章 Git分支/02-分支合并与冲突.md|02 分支合并与冲突]]

---

## 🧬 分支是什么

![[书籍阅读/Pro Git/第3章 Git分支/img/图3-1-提交对象与树对象.webp|460]]

*图 3.1　提交对象与树对象（原书插图）*

*一次提交对象包含树指针、父提交指针和提交信息。*

![[书籍阅读/Pro Git/第3章 Git分支/img/图3-2-提交及其父提交.webp|460]]

*图 3.2　提交及其父提交（原书插图）*

*多个提交通过 parent 串成历史链。*

![[书籍阅读/Pro Git/第3章 Git分支/img/图3-3-分支与提交历史.webp|460]]

*图 3.3　分支与提交历史（原书插图）*

*分支（如 `master`）只是一个指向链尾提交的 40 字节文件；`HEAD` 是指向"当前分支"的符号引用。*

```bash
git branch testing          # 只创建一个指针，不复制任何文件
git switch testing          # 现代推荐（旧写法 git checkout testing）
git switch -c hotfix        # 创建并切换（旧写法 git checkout -b hotfix）
git branch -v               # 查看各分支最新提交
```

![[书籍阅读/Pro Git/第3章 Git分支/img/图3-5-HEAD指向分支.webp|460]]

*图 3.5　HEAD指向分支（原书插图）*

![[书籍阅读/Pro Git/第3章 Git分支/img/图3-6-HEAD指向当前分支.webp|460]]

*图 3.6　HEAD指向当前分支（原书插图）*

*提交后，HEAD 所指的分支指针前进；`git log` 默认只显示从 HEAD 可达的提交。*

![[书籍阅读/Pro Git/第3章 Git分支/img/图3-8-检出时HEAD移动.webp|460]]

*图 3.8　检出时HEAD移动（原书插图）*

*切换分支时，HEAD 与工作区文件一起切换到目标分支的快照——所以切换前工作区最好干净。*

| 命令 | 作用 |
| :--- | :--- |
| `git branch <name>` | 建分支（不切换） |
| `git switch <name>` | 切分支 |
| `git switch -c <name>` | 建并切 |
| `git branch -d <name>` | 删除已合并分支（`-D` 强制删） |

> [!info] 书 × 当前 Git 核对
> 原书统一用 `git checkout` 切分支；Git 2.23 引入 `git switch` 专门负责分支切换，避免 `checkout` 同时管"切分支"和"还原文件"带来的歧义。默认分支名也由 master 逐渐转向 main（`init.defaultBranch`）。

**🧠 自测（3 题）**

1. 为什么说 Git 创建分支几乎零成本？
2. `HEAD` 与分支的关系是什么？何谓 detached HEAD？
3. 切换分支前为什么要求工作区干净？

> [!quote]- 参考答案
> 1. 只写一个 41 字节的引用文件，不复制文件、不生成提交。
> 2. HEAD 通常是指向当前分支名的符号引用；直接指向某个提交（而非分支名）即 detached HEAD，此时新提交不属于任何分支。
> 3. 切换会用目标分支快照替换工作区；未提交改动可能冲突或被带过去造成混乱。

🔗 **前置**：[[书籍阅读/Pro Git/第1章 起步/02-Git是什么|1-02 Git 是什么]] ｜ **相关**：[[书籍阅读/Pro Git/第3章 Git分支/02-分支合并与冲突|02 分支合并与冲突]]、[[书籍阅读/Pro Git/第10章 Git内部原理/03-Git引用|10-03 Git 引用]]

⬅️ [[书籍阅读/Pro Git/第3章 Git分支/00-第3章导读.md|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/Pro Git/第3章 Git分支/02-分支合并与冲突.md|02 分支合并与冲突]] ➡️
