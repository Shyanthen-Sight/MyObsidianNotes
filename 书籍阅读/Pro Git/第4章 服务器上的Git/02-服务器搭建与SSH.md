---
title: 02 服务器搭建与SSH
tags: [Git, 读书总结, 服务器]
book: Pro Git (2nd Edition)
chapter: 4
section: 02
doc_snapshot: Git v2.55.0 (2026-12-25 核对)
---

# 02 · 服务器搭建与SSH

> [!quote] 一句话核心
> 共享服务器上的 Git 仓库本质上是一个**裸仓库（bare repo）**；给每个协作者生成 SSH 公钥并写入 `authorized_keys`，即可免密且安全地推送。

[[书籍阅读/Pro Git/第4章 服务器上的Git/00-第4章导读.md|🏠 本章导读]] ｜ 上一篇 [[书籍阅读/Pro Git/第4章 服务器上的Git/01-协议选型.md|01 协议选型]] ｜ 下一篇 [[书籍阅读/Pro Git/第4章 服务器上的Git/03-服务形态.md|03 服务形态]]

---

## 📦 裸仓库

```bash
sudo mkdir -p /srv/git
sudo chown git:git /srv/git
cd /srv/git
sudo -u git git init --bare project.git
```

裸仓库没有工作区（只有 `.git` 内容），专门用来被推送与克隆；直接往非裸仓库的当前分支推送会被 Git 拒绝。

```bash
git clone git@server:/srv/git/project.git
git remote add origin git@server:/srv/git/project.git
```

## 🔑 SSH 公钥

```bash
ssh-keygen -t ed25519 -C "you@example.com"   # 现代推荐 ed25519
ssh-copy-id git@server                        # 或手动追加 ~/.ssh/authorized_keys
ssh -T git@server                             # 验证连接
```

> [!info] 书 × 当前 Git 核对
> 原书用 `ssh-keygen -t rsa`；现代推荐 `ed25519`（更短、更快、更安全）。Windows 上还可用 `ssh-agent` 管理密钥，或用 Git Credential Manager 处理 HTTPS 的 PAT。

## 🛡️ 最小权限

- 建立专用 `git` 系统用户，将其登录 shell 设为 `git-shell`，只允许 Git 操作、禁止普通 SSH 登录。
- 多人协作时可用 `gitolite` 等工具做仓库级读写权限控制，而不必为每人开系统账号。

**🧠 自测（2 题）**

1. 为什么共享仓库要用 `git init --bare`？
2. 如何限制 `git` 系统用户只能执行 Git 相关命令？

> [!quote]- 参考答案
> 1. 裸仓库无工作区，避免直接推送覆盖某人正在检出的文件，也避免工作区与 HEAD 不一致。
> 2. 把该用户的登录 shell 设为 `/usr/bin/git-shell`。

🔗 **前置**：[[书籍阅读/Pro Git/第4章 服务器上的Git/01-协议选型|01 协议选型]] ｜ **相关**：[[书籍阅读/Pro Git/第4章 服务器上的Git/03-服务形态|03 服务形态]]

⬅️ [[书籍阅读/Pro Git/第4章 服务器上的Git/00-第4章导读.md|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/Pro Git/第4章 服务器上的Git/03-服务形态.md|03 服务形态]] ➡️
