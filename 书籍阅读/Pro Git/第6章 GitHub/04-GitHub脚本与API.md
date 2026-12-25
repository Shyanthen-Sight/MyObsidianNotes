---
title: 04 GitHub脚本与API
tags: [Git, 读书总结, 自动化]
book: Pro Git (2nd Edition)
chapter: 6
section: 04
doc_snapshot: Git v2.55.0 (2026-12-25 核对)
---

# 04 · GitHub脚本与API

> [!quote] 一句话核心
> GitHub 的 REST/GraphQL API 与 Webhook 让仓库管理、Issue 流转、CI 状态回写都能自动化；自动化入口从**个人访问令牌（PAT）或服务账号**开始。

[[书籍阅读/Pro Git/第6章 GitHub/00-第6章导读.md|🏠 本章导读]] ｜ 上一篇 [[书籍阅读/Pro Git/第6章 GitHub/03-维护项目与组织管理.md|03 维护项目与组织管理]]

---

## 🔑 生成访问令牌

![[书籍阅读/Pro Git/第6章 GitHub/img/图6-53-在设置的应用页签生成访问令牌.webp|460]]

*图 6.53　在设置的应用页签生成访问令牌（原书插图）*

*在 Settings → Developer settings → Personal access tokens 生成令牌，按最小权限勾选 scope 并妥善保管。*

```bash
curl -H "Authorization: Bearer $GITHUB_TOKEN" \
     https://api.github.com/repos/octocat/hello-world/issues
```

> [!warning] 令牌安全
> 令牌等同于密码：不要提交进仓库，用环境变量或密钥管理服务保存，设置过期时间，遵循最小权限原则。一旦泄露立即吊销。

## 🪝 服务与 Webhook

![[书籍阅读/Pro Git/第6章 GitHub/img/图6-49-服务与钩子配置区.webp|460]]

*图 6.49　服务与钩子配置区（原书插图）* ![[书籍阅读/Pro Git/第6章 GitHub/img/图6-50-邮件服务配置.webp|460]]

*图 6.50　邮件服务配置（原书插图）* ![[书籍阅读/Pro Git/第6章 GitHub/img/图6-51-Web钩子配置.webp|460]]

*图 6.51　Web钩子配置（原书插图）* ![[书籍阅读/Pro Git/第6章 GitHub/img/图6-52-Web钩子调试信息.webp|460]]

*图 6.52　Web钩子调试信息（原书插图）*

*配置邮件服务或 Webhook：当 push / PR / Issue 事件发生时，GitHub 向你的 URL 发送 POST 回调，并可在页面查看投递日志与响应以便调试。*

自动化典型场景：
- 新 PR 自动打标签、分配 reviewer、触发 CI；
- 提交状态回写到 PR（commit status / check runs）：![[书籍阅读/Pro Git/第6章 GitHub/img/图6-55-通过API设置提交状态.webp|460]]

*图 6.55　通过API设置提交状态（原书插图）*
- 通过 API 自动评论或汇总日报：![[书籍阅读/Pro Git/第6章 GitHub/img/图6-54-通过API发布的评论.webp|460]]

*图 6.54　通过API发布的评论（原书插图）*

> [!info] 书 × 当前 GitHub 核对
> 原书的 "Services" 集成区与 OAuth App 用法已大幅调整：现在推荐 **GitHub Apps + Fine-grained PAT**，权限粒度更细；Webhook 配置位于 Settings → Webhooks，且支持 deliveries 重放。

**🧠 自测（2 题）**

1. PAT 泄露后应该立即做什么？
2. Webhook 与轮询 API 相比优势在哪？

> [!quote]- 参考答案
> 1. 立刻在 GitHub 设置中 Revoke 吊销，再生成新令牌并检查仓库是否被异常操作。
> 2. 事件驱动、实时推送、无需持续轮询，减少请求配额消耗与延迟。

🔗 **前置**：[[书籍阅读/Pro Git/第6章 GitHub/03-维护项目与组织管理|03 维护项目与组织管理]] ｜ **相关**：[[书籍阅读/Pro Git/第8章 自定义Git/03-Git钩子与强制策略|8-03 Git 钩子]]

⬅️ [[书籍阅读/Pro Git/第6章 GitHub/00-第6章导读.md|🏠 本章导读]]
