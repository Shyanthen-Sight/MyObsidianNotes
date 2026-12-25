---
title: 03 Git钩子与强制策略
tags: [Git, 读书总结, 钩子]
book: Pro Git (2nd Edition)
chapter: 8
section: 03
doc_snapshot: Git v2.55.0 (2026-12-25 核对)
---

# 03 · Git钩子与强制策略

> [!quote] 一句话核心
> 钩子是在 Git 生命周期（提交、推送、接收）自动触发的脚本；客户端钩子便于本地自查，服务端钩子是团队规范的真正强制点。

[[书籍阅读/Pro Git/第8章 自定义Git/00-第8章导读.md|🏠 本章导读]] ｜ 上一篇 [[书籍阅读/Pro Git/第8章 自定义Git/02-Git属性.md|02 Git属性]]

---

## 🪝 常用钩子

| 钩子 | 触发时机 | 能否阻止操作 | 典型用途 |
| :--- | :--- | :---: | :--- |
| `pre-commit` | `git commit` 前 | 是 | 代码风格、lint、单测、空白检查 |
| `prepare-commit-msg` | 打开编辑器前 | 否 | 自动填充模板/Issue 号 |
| `commit-msg` | 消息写完后 | 是 | 校验提交信息格式（Conventional Commits） |
| `post-commit` | 提交完成后 | 否 | 通知、本地构建 |
| `pre-rebase` | rebase 前 | 是 | 禁止变基已推送分支 |
| `pre-push` | push 前 | 是 | 跑测试、检查是否误推密钥 |
| `pre-receive` / `update` | 服务端收 push 时 | 是 | 拒绝非快进、强制审核、校验签名 |
| `post-receive` | 服务端收完后 | 否 | 触发 CI、部署、发邮件 |

```bash
# .git/hooks/pre-commit 示例
#!/bin/sh
git diff --cached --check || exit 1
npm test || exit 1
```

退出码非 0 即中止操作。

## 🛡️ 服务端强制策略示例

原书给出一套完整服务端策略：用 `pre-receive` 拒绝非快进推送、检查提交邮箱、校验提交信息格式、禁止修改已发布历史，从而把团队规范从"口头约定"变为"推不上去就是推不上去"。

> [!info] 书 × 当前 Git 核对
> 原书把钩子脚本放在每个仓库的 `.git/hooks/`（不会被 clone 复制，需手工分发）；Git 2.9+ 支持 `git config core.hooksPath <共享目录>`，可结合仓库内 `githooks/` 与安装脚本统一分发。实际团队更常用 pre-commit 框架、Husky、CI + 分支保护来落地。

**🧠 自测（3 题）**

1. 客户端钩子与服务端钩子在"强制力"上有何区别？
2. 如何阻止不符合格式的提交信息？
3. 为什么 `.git/hooks` 里的脚本不会随 clone 传给别人？

> [!quote]- 参考答案
> 1. 客户端钩子可被 `--no-verify` 或删文件绕过；服务端钩子由服务器执行，是无法绕过的强制关卡。
> 2. 写 `commit-msg` 钩子校验 `$1` 中的消息格式，不符合则非 0 退出。
> 3. `.git/` 是本地私有元数据，不随仓库内容传输；需借助 `core.hooksPath`、安装脚本或 CI 分发。

🔗 **前置**：[[书籍阅读/Pro Git/第8章 自定义Git/01-Git配置|01 Git 配置]] ｜ **相关**：[[书籍阅读/Pro Git/第5章 分布式Git/03-维护项目|5-03 维护项目]]、[[书籍阅读/Pro Git/第6章 GitHub/04-GitHub脚本与API|6-04 自动化]]

⬅️ [[书籍阅读/Pro Git/第8章 自定义Git/00-第8章导读.md|🏠 本章导读]]
