---
title: 04 GitLab与托管服务
tags: [Git, 读书总结, GitLab]
book: Pro Git (2nd Edition)
chapter: 4
section: 04
doc_snapshot: Git v2.55.0 (2026-12-25 核对)
---

# 04 · GitLab与托管服务

> [!quote] 一句话核心
> 自托管平台以 GitLab 为代表，把仓库、Issue、MR、CI/CD、权限与审计整合为一体化 DevOps 平台；不想运维则选 GitHub / Bitbucket 等托管服务。

[[书籍阅读/Pro Git/第4章 服务器上的Git/00-第4章导读.md|🏠 本章导读]] ｜ 上一篇 [[书籍阅读/Pro Git/第4章 服务器上的Git/03-服务形态.md|03 服务形态]]

---

## 🦊 GitLab 管理入口

![[书籍阅读/Pro Git/第4章 服务器上的Git/img/图4-2-GitLab菜单中的管理区域.webp|460]]

*图 4.2　GitLab菜单中的管理区域（原书插图）*

*管理区域提供用户、组、项目与运行器（Runner）的全局配置。*

![[书籍阅读/Pro Git/第4章 服务器上的Git/img/图4-3-GitLab用户管理界面.webp|460]]

*图 4.3　GitLab用户管理界面（原书插图）*

*用户管理：创建/停用账号、设置管理员权限、控制外部认证。*

![[书籍阅读/Pro Git/第4章 服务器上的Git/img/图4-4-GitLab组管理界面.webp|460]]

*图 4.4　GitLab组管理界面（原书插图）*

*组管理：以组为单位统一授予项目权限，成员继承组的角色，适合团队与部门层级。*

| 角色 | 典型权限 |
| :--- | :--- |
| Guest | 看公开项目、提 Issue |
| Reporter | 克隆、提交 Issue |
| Developer | 推分支、创建合并请求 |
| Maintainer | 合并、管理分支保护与标签 |
| Owner | 删除项目、管理成员与设置 |

## 🆚 自建 vs 托管

- **自建 GitLab**：数据留在内网、可定制 CI 与合规策略，但需维护升级、备份与 Runner。
- **托管（GitHub / GitLab.com / Bitbucket / Gitee）**：零运维、生态与集成丰富，按席位/私有仓库收费。

> [!tip] 小型团队建议
> 若无强合规要求，托管平台的成本通常远低于自建；需要自建时，用 Docker / Omnibus 安装 GitLab 比从源码搭 GitWeb + 钩子省心得多。

**🧠 自测（2 题）**

1. GitLab 中为什么要用"组"来管理成员而不是逐项目授权？
2. 什么情况下值得自建 GitLab？

> [!quote]- 参考答案
> 1. 组统一承载角色与权限，成员自动继承组内所有项目权限，减少重复维护与遗漏。
> 2. 数据合规/内网隔离、需要定制 CI 与审计、或有大量内部仓库与成本控制诉求时。

🔗 **前置**：[[书籍阅读/Pro Git/第4章 服务器上的Git/03-服务形态|03 服务形态]] ｜ **相关**：[[书籍阅读/Pro Git/第6章 GitHub/03-维护项目与组织管理|6-03 维护项目与组织管理]]

⬅️ [[书籍阅读/Pro Git/第4章 服务器上的Git/00-第4章导读.md|🏠 本章导读]]
