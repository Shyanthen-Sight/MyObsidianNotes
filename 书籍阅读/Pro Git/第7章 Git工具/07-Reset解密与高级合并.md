---
title: 07 Reset解密与高级合并
tags: [Git, 读书总结, reset, merge]
book: Pro Git (2nd Edition)
chapter: 7
section: 07
doc_snapshot: Git v2.55.0 (2026-12-25 核对)
---

# 07 · Reset解密与高级合并

> [!quote] 一句话核心
> `reset` 的三个模式只差"移动 HEAD、重置索引、重置工作区"做了几步；看懂这张表，`reset` 与 `checkout` 的行为就能完全推导出来。

[[书籍阅读/Pro Git/第7章 Git工具/00-第7章导读.md|🏠 本章导读]] ｜ 上一篇 [[书籍阅读/Pro Git/第7章 Git工具/06-重写历史.md|06 重写历史]] ｜ 下一篇 [[书籍阅读/Pro Git/第7章 Git工具/08-Rerere与合并策略.md|08 Rerere与合并策略]]

---

## 🧠 Reset 三阶段

![[书籍阅读/Pro Git/第7章 Git工具/img/图7-2-Git典型工作流.webp|460]]

*图 7.2　Git典型工作流（原书插图）*

*Git 典型工作流：工作区 → 索引 → HEAD。*

![[书籍阅读/Pro Git/第7章 Git工具/img/图7-9-含三次提交的仓库.webp|460]]

*图 7.9　含三次提交的仓库（原书插图）*

*起点：三次提交，HEAD 指向 C3。*

| 模式 | 移动 HEAD 所在分支 | 重置索引（暂存区） | 重置工作区 | 结果 |
| :--- | :---: | :---: | :---: | :--- |
| `--soft` | 是 | 否 | 否 | 改动留在暂存区，可重新 commit |
| `--mixed`（默认） | 是 | 是 | 否 | 改动退回工作区，未暂存 |
| `--hard` | 是 | 是 | 是 | 全部丢弃（**最危险**） |

![[书籍阅读/Pro Git/第7章 Git工具/img/图7-10-软重置.webp|460]]

*图 7.10　软重置（原书插图）*

*soft：只把分支指针回退，暂存区仍保留 C3 的内容。*

![[书籍阅读/Pro Git/第7章 Git工具/img/图7-11-混合重置.webp|460]]

*图 7.11　混合重置（原书插图）*

*mixed：指针与索引都回退，C3 的内容留在工作区成为未暂存改动。*

![[书籍阅读/Pro Git/第7章 Git工具/img/图7-12-硬重置.webp|460]]

*图 7.12　硬重置（原书插图）*

*hard：指针、索引、工作区全部回退到 C2，改动彻底消失。*

```bash
git reset --soft HEAD~      # 撤销提交但保留暂存，常用于重新组织提交
git reset HEAD~             # 默认 --mixed：撤销提交并取消暂存
git reset --hard HEAD~      # 连工作区一起丢弃
git reset HEAD~ file.txt    # 带路径：只把 file.txt 从暂存区退回（不移动 HEAD）
```

> [!info] 带路径时的行为
> 原书特别强调：`git reset <commit> -- <path>` **不移动 HEAD**，只把指定路径的索引重置到该提交（等价于旧版 `git reset HEAD <file>` 的取消暂存），现代用 `git restore --staged <file>` 更直观。见 [[书籍阅读/Pro Git/第2章 Git基础/04-撤销操作|2-04]]。

## ⚔️ checkout 与 reset 对比

![[书籍阅读/Pro Git/第7章 Git工具/img/图7-19-git checkout与git reset对比.webp|460]]

*图 7.19　git checkout与git reset对比（原书插图）*

*两者都移动 HEAD，但 `reset` 移动 HEAD 所指的分支指针，`checkout <commit>` 只移动 HEAD 本身（进入 detached HEAD）。*

## 🧩 合并进阶与撤销合并

![[书籍阅读/Pro Git/第7章 Git工具/img/图7-20-误产生的合并提交.webp|460]]

*图 7.20　误产生的合并提交（原书插图）*

*误合并不该合的分支产生了一个合并提交。*

![[书籍阅读/Pro Git/第7章 Git工具/img/图7-21-git reset hard HEAD~后的历史.webp|460]]

*图 7.21　git reset hard HEAD~后的历史（原书插图）*

*`git reset --hard HEAD~` 可丢弃该合并提交（仅限本地未推送）。*

![[书籍阅读/Pro Git/第7章 Git工具/img/图7-22-git revert -m 1后的历史.webp|460]]

*图 7.22　git revert -m 1后的历史（原书插图）*

*已推送的合并错误应用 `git revert -m 1 <merge-sha>` 生成反向提交，`-m 1` 指定保留第一父主线。*

![[书籍阅读/Pro Git/第7章 Git工具/img/图7-23-含错误合并的历史.webp|460]]

*图 7.23　含错误合并的历史（原书插图）* ![[书籍阅读/Pro Git/第7章 Git工具/img/图7-24-重新合并被撤销的合并后.webp|460]]

*图 7.24　重新合并被撤销的合并后（原书插图）*

*若后来又想重新合并被 revert 的分支：必须先 revert 那个 revert 提交，再重新 merge，否则 Git 认为已合并过而拒绝。*

| 合并策略 | 行为 |
| :--- | :--- |
| `recursive` / `ort` | 三方合并默认策略（现代默认 `ort`） |
| `-X ours` / `-X theirs` | 冲突时自动选当前 / 对方版本（仅针对冲突块） |
| `--no-ff` | 即使可快进也生成合并提交，保留分支痕迹 |
| `--squash` | 合并改动到工作区/索引但不生成合并提交，手动提交 |

**🧠 自测（3 题）**

1. `--soft`、`--mixed`、`--hard` 分别重置了哪三个区域？
2. 撤销一个**已推送**的错误合并提交用什么命令？为什么要加 `-m 1`？
3. `git reset HEAD~ -- file.txt` 会不会移动 HEAD？

> [!quote]- 参考答案
> 1. soft 只移动分支指针；mixed 再加重置索引；hard 再加重置工作区。
> 2. `git revert -m 1 <merge-sha>`；合并提交有两个父，`-m 1` 指明以第一父为主线来反转第二父带来的改动。
> 3. 不会；带路径时只重置该文件的索引条目，不动 HEAD。

🔗 **前置**：[[书籍阅读/Pro Git/第2章 Git基础/04-撤销操作|2-04 撤销操作]] ｜ **相关**：[[书籍阅读/Pro Git/第3章 Git分支/02-分支合并与冲突|3-02 合并与冲突]]、[[书籍阅读/Pro Git/第10章 Git内部原理/03-Git引用|10-03 Git 引用]]

⬅️ [[书籍阅读/Pro Git/第7章 Git工具/00-第7章导读.md|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/Pro Git/第7章 Git工具/08-Rerere与合并策略.md|08 Rerere与合并策略]] ➡️
