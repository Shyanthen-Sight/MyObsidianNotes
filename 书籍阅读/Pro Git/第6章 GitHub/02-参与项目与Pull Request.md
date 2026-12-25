---
title: 02 参与项目与Pull Request
tags: [Git, 读书总结, PR]
book: Pro Git (2nd Edition)
chapter: 6
section: 02
doc_snapshot: Git v2.55.0 (2026-12-25 核对)
---

# 02 · 参与项目与Pull Request

> [!quote] 一句话核心
> GitHub 的协作单位是 Pull Request：Fork → 建主题分支 → 推到自己仓库 → 开 PR → 评审与讨论 → 维护者合并；PR 也是代码评审与持续集成的汇聚点。

[[书籍阅读/Pro Git/第6章 GitHub/00-第6章导读.md|🏠 本章导读]] ｜ 上一篇 [[书籍阅读/Pro Git/第6章 GitHub/01-账号与安全.md|01 账号与安全]] ｜ 下一篇 [[书籍阅读/Pro Git/第6章 GitHub/03-维护项目与组织管理.md|03 维护项目与组织管理]]

---

## 🔀 标准流程

![[书籍阅读/Pro Git/第6章 GitHub/img/图6-8-Fork按钮.webp|460]]

*图 6.8　Fork按钮（原书插图）*

*点 Fork 把项目复制到自己账号下。*

![[书籍阅读/Pro Git/第6章 GitHub/img/图6-9-目标贡献项目.webp|460]]

*图 6.9　目标贡献项目（原书插图）*

*找到想贡献的目标项目。*

![[书籍阅读/Pro Git/第6章 GitHub/img/图6-10-创建合并请求按钮.webp|460]]

*图 6.10　创建合并请求按钮（原书插图）* ![[书籍阅读/Pro Git/第6章 GitHub/img/图6-11-合并请求创建页.webp|460]]

*图 6.11　合并请求创建页（原书插图）*

*在自己仓库改完并推送后，点 "Pull Request" 创建 PR，选择源分支与目标分支。*

```bash
git clone git@github.com:<you>/<repo>.git
git remote add upstream git@github.com:<owner>/<repo>.git
git switch -c fix-login
# ... 修改、提交 ...
git push -u origin fix-login
# 打开 GitHub 创建 Pull Request
```

## 💬 评审、冲突与交叉引用

![[书籍阅读/Pro Git/第6章 GitHub/img/图6-12-对PR中指定代码行评论.webp|460]]

*图 6.12　对PR中指定代码行评论（原书插图）*

*可对 PR 中某一行直接评论，形成行级评审。*

![[书籍阅读/Pro Git/第6章 GitHub/img/图6-13-以邮件通知形式发送的评论.webp|460]]

*图 6.13　以邮件通知形式发送的评论（原书插图）*

*评论同时以邮件通知形式推送给订阅者，回复邮件会回到讨论线程。*

![[书籍阅读/Pro Git/第6章 GitHub/img/图6-16-PR无法干净合并.webp|460]]

*图 6.16　PR无法干净合并（原书插图）* ![[书籍阅读/Pro Git/第6章 GitHub/img/图6-17-PR现已可干净合并.webp|460]]

*图 6.17　PR现已可干净合并（原书插图）*

*目标分支前进导致冲突时，需在自己的分支 fetch + rebase/merge 并强制更新，PR 才会变成"可干净合并"。*

![[书籍阅读/Pro Git/第6章 GitHub/img/图6-18-PR中的交叉引用.webp|460]]

*图 6.18　PR中的交叉引用（原书插图）* ![[书籍阅读/Pro Git/第6章 GitHub/img/图6-19-PR中渲染后的交叉引用.webp|460]]

*图 6.19　PR中渲染后的交叉引用（原书插图）*

*在提交或评论里写 `#123` 可交叉引用 Issue/PR，合并时可用 `Closes #123` 自动关闭。*

## ✍️ GitHub 风格 Markdown（GFM）

![[书籍阅读/Pro Git/第6章 GitHub/img/图6-21-GFM书写与渲染对比.webp|460]]

*图 6.21　GFM书写与渲染对比（原书插图）*

*GFM 书写与渲染效果对比。*

![[书籍阅读/Pro Git/第6章 GitHub/img/图6-22-Markdown评论中的任务清单.webp|460]]

*图 6.22　Markdown评论中的任务清单（原书插图）* ![[书籍阅读/Pro Git/第6章 GitHub/img/图6-23-PR列表中的任务清单统计.webp|460]]

*图 6.23　PR列表中的任务清单统计（原书插图）*

*任务清单 `- [ ]` / `- [x]` 会在 PR 列表中汇总完成进度。*

![[书籍阅读/Pro Git/第6章 GitHub/img/图6-24-渲染后的围栏代码块.webp|460]]

*图 6.24　渲染后的围栏代码块（原书插图）* ![[书籍阅读/Pro Git/第6章 GitHub/img/图6-25-渲染后的引用示例.webp|460]]

*图 6.25　渲染后的引用示例（原书插图）* ![[书籍阅读/Pro Git/第6章 GitHub/img/图6-28-拖拽上传图片并自动嵌入.webp|460]]

*图 6.28　拖拽上传图片并自动嵌入（原书插图）*

*围栏代码、引用、Emoji 与拖拽上传图片（自动嵌入）都是 PR 讨论的常用能力。*

> [!tip] PR 描述模板
> 说清"改了什么 / 为什么 / 怎么验证 / 关联哪个 Issue"，并附上截图或测试命令，能显著加快评审。

**🧠 自测（3 题）**

1. Fork 之后 `origin` 与 `upstream` 分别指向谁？
2. PR 出现 "This branch has conflicts" 时该怎么修？
3. 如何让合并 PR 时自动关闭对应 Issue？

> [!quote]- 参考答案
> 1. origin 是你自己的 fork，upstream 是原始上游项目。
> 2. `git fetch upstream`，在自己的主题分支上 rebase/merge `upstream/main`，解决冲突后 `git push --force-with-lease origin <branch>`。
> 3. 在 PR 描述或提交信息中写 `Closes #123` / `Fixes #123`。

🔗 **前置**：[[书籍阅读/Pro Git/第6章 GitHub/01-账号与安全|01 账号与安全]] ｜ **相关**：[[书籍阅读/Pro Git/第5章 分布式Git/02-向项目贡献代码|5-02 贡献代码]]

⬅️ [[书籍阅读/Pro Git/第6章 GitHub/00-第6章导读.md|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/Pro Git/第6章 GitHub/03-维护项目与组织管理.md|03 维护项目与组织管理]] ➡️
