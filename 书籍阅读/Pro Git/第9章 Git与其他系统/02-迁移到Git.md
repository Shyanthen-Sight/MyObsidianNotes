---
title: 02 迁移到Git
tags: [Git, 读书总结, 迁移]
book: Pro Git (2nd Edition)
chapter: 9
section: 02
doc_snapshot: Git v2.55.0 (2026-12-25 核对)
---

# 02 · 迁移到Git

> [!quote] 一句话核心
> 迁移的关键是**一次性把历史导干净、校验完整性与作者映射，再让全员切换工作流**；工具（svn2git / p4-to-git / import）只是其中一环。

[[书籍阅读/Pro Git/第9章 Git与其他系统/00-第9章导读.md|🏠 本章导读]] ｜ 上一篇 [[书籍阅读/Pro Git/第9章 Git与其他系统/01-Git作为客户端.md|01 Git作为客户端]]

---

## 📋 迁移检查清单

1. **盘点现状**：仓库数量、分支/标签、大文件、外部依赖、CI 脚本、权限矩阵。
2. **导出历史**：
   ```bash
   git svn clone https://svn.example.com/repo --authors-file=authors.txt --no-metadata
   ```
   `authors.txt` 把 SVN 用户名映射成 `Name <email>`，否则作者信息残缺、贡献统计对不上。
3. **清理历史**：移除误提交的大文件与敏感信息（现代用 `git filter-repo`），缩小仓库体积。
4. **校验**：比对提交数、分支/标签、关键文件内容；跑一遍构建与测试。
5. **并行期**：设定切换日，冻结旧库写入，推送到新 Git 远程，全员重新克隆。
6. **归档旧库**：只读保留若干月，避免丢失历史追溯。

| 来源 | 常用工具 |
| :--- | :--- |
| Subversion | `git svn` + `svn2git`（清理标签/分支） |
| Perforce | `git-p4` / Git Fusion / `p4-to-git` |
| Mercurial | `hg-fast-export` / `git hg clone` |
| CVS / TFVC | `cvs2svn` → git、`git-tfs` |

> [!warning] 迁移不是"导完就结束"
> 最大的成本往往是**协作流程转换**：SVN 用户习惯主干直推，需要配套分支保护、PR 流程与培训，否则很快把 Git 用成"分布式 SVN"。

**🧠 自测（2 题）**

1. 从 SVN 迁移时为什么要提供 `authors.txt`？
2. 历史导出后为什么还要做一次构建/测试与数据比对？

> [!quote]- 参考答案
> 1. SVN 只存用户名，Git 提交需要 `Name <email>`；映射文件保证作者归属与贡献统计正确。
> 2. 验证导出没有丢分支/标签/文件、换行与属性转换未破坏构建，避免切换后才发现历史或内容有缺口。

🔗 **前置**：[[书籍阅读/Pro Git/第9章 Git与其他系统/01-Git作为客户端|01 Git 作为客户端]] ｜ **相关**：[[书籍阅读/Pro Git/第7章 Git工具/06-重写历史|7-06 重写历史]]

⬅️ [[书籍阅读/Pro Git/第9章 Git与其他系统/00-第9章导读.md|🏠 本章导读]]
