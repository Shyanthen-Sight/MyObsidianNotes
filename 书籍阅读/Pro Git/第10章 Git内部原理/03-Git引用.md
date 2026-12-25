---
title: 03 Git引用
tags: [Git, 读书总结, 引用, reflog]
book: Pro Git (2nd Edition)
chapter: 10
section: 03
doc_snapshot: Git v2.55.0 (2026-12-25 核对)
---

# 03 · Git引用

> [!quote] 一句话核心
> 分支与标签只是保存在 `.git/refs/` 下、内容为某个提交哈希的**文本文件**；`HEAD` 通常是指向分支名的符号引用，reflog 则记录引用移动的历史。

[[书籍阅读/Pro Git/第10章 Git内部原理/00-第10章导读.md|🏠 本章导读]] ｜ 上一篇 [[书籍阅读/Pro Git/第10章 Git内部原理/02-Git对象.md|02 Git对象]] ｜ 下一篇 [[书籍阅读/Pro Git/第10章 Git内部原理/04-打包文件与refspec.md|04 打包文件与refspec]]

---

## 📁 引用文件长什么样

```bash
cat .git/refs/heads/main       # 40 位提交哈希
cat .git/HEAD                  # ref: refs/heads/main
git symbolic-ref HEAD          # 查看 HEAD 指向的分支
git update-ref refs/heads/main <sha>   # 底层方式移动分支
git show-ref                   # 列出所有引用
```

![[书籍阅读/Pro Git/第10章 Git内部原理/img/图10-3-Git目录中所有可达对象.webp|460]]

*图 10.3　Git目录中所有可达对象（原书插图）*

*Git 目录中所有从引用可达的对象。*

![[书籍阅读/Pro Git/第10章 Git内部原理/img/图10-4-含分支头引用的Git目录对象.webp|460]]

*图 10.4　含分支头引用的Git目录对象（原书插图）*

*加上分支头引用后，才能从大量对象中识别出"活历史"。*

| 引用 | 路径 | 是否随提交移动 |
| :--- | :--- | :---: |
| 分支 | `refs/heads/<name>` | 是 |
| 远程跟踪分支 | `refs/remotes/<remote>/<name>` | fetch/push 时更新 |
| 标签 | `refs/tags/<name>` | 否（固定指向） |
| HEAD | `.git/HEAD` | 符号引用，随 checkout 变 |

## 🆘 reflog：误操作的后悔药

```bash
git reflog                       # 看 HEAD 最近移动轨迹
git reflog show main             # 看某分支的移动轨迹
git checkout -b rescue HEAD@{3}  # 回到某个历史位置
```

> [!warning] reflog 不是永久的
> 默认 90 天后过期（`gc.reflogExpire`），不可达提交默认 30 天后被 `git gc` 清理（`gc.pruneExpire`）；误删分支/误 reset --hard 后**越早用 reflog 找回越好**。

**🧠 自测（3 题）**

1. Git 的"分支"在磁盘上究竟是什么？
2. `HEAD` 处于 detached 状态时文件内容是什么？
3. `git reset --hard` 之后怎么找回丢失的提交？

> [!quote]- 参考答案
> 1. `.git/refs/heads/<name>` 下存着目标提交哈希的普通文本文件。
> 2. 直接存一个 40 位提交哈希，而不是 `ref: refs/heads/...`。
> 3. 用 `git reflog` 找到 reset 前的提交哈希，再 `git checkout -b rescue <sha>` 或 `git reset --hard <sha>`。

🔗 **前置**：[[书籍阅读/Pro Git/第10章 Git内部原理/02-Git对象|02 Git 对象]] ｜ **相关**：[[书籍阅读/Pro Git/第3章 Git分支/01-分支本质与HEAD|3-01 分支本质与 HEAD]]、[[书籍阅读/Pro Git/第10章 Git内部原理/06-维护与数据恢复|06 维护与数据恢复]]

⬅️ [[书籍阅读/Pro Git/第10章 Git内部原理/00-第10章导读.md|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/Pro Git/第10章 Git内部原理/04-打包文件与refspec.md|04 打包文件与refspec]] ➡️
