---
title: 08 Rerere与合并策略
tags: [Git, 读书总结, 合并]
book: Pro Git (2nd Edition)
chapter: 7
section: 08
doc_snapshot: Git v2.55.0 (2026-12-25 核对)
---

# 08 · Rerere与合并策略

> [!quote] 一句话核心
> `rerere`（重用已记录的冲突解法）会把你解决过的冲突存档，下次遇到相同冲突自动套用；配合冲突分析工具与自定义合并驱动可大幅降低重复合并成本。

[[书籍阅读/Pro Git/第7章 Git工具/00-第7章导读.md|🏠 本章导读]] ｜ 上一篇 [[书籍阅读/Pro Git/第7章 Git工具/07-Reset解密与高级合并.md|07 Reset解密与高级合并]] ｜ 下一篇 [[书籍阅读/Pro Git/第7章 Git工具/09-调试子模块与凭证.md|09 调试子模块与凭证]]

---

## ♻️ 启用 rerere

```bash
git config --global rerere.enabled true
git config --global rerere.autoupdate true   # 解决后自动 git add
```

原理：首次冲突时把冲突内容与你的解法存进 `.git/rr-cache`，以后遇到相同冲突直接复用。

![[书籍阅读/Pro Git/第7章 Git工具/img/图7-25-两分支改动同一文件同一位置.webp|460]]

*图 7.25　两分支改动同一文件同一位置（原书插图）*

*两分支对同一文件同一区域做了不同修改。*

![[书籍阅读/Pro Git/第7章 Git工具/img/图7-26-记录的文件冲突解决方案.webp|460]]

*图 7.26　记录的文件冲突解决方案（原书插图）*

*首次手动解决后，rerere 记录下此冲突与对应解法。*

![[书籍阅读/Pro Git/第7章 Git工具/img/图7-27-用历史方案自动解决冲突.webp|460]]

*图 7.27　用历史方案自动解决冲突（原书插图）*

*再次合并（或 rebase 重放）遇到同一冲突时，自动套用已存解法。*

> [!tip] 适用场景
> 长期维护的 `develop`/`release` 分支反复与主题分支合并、或反复 rebase 同一组提交时，rerere 最省心；可用 `git rerere status` 与 `git rerere diff` 查看存档状态。

## 🔬 冲突分析工具

```bash
git diff --check              # 查残留冲突标记
git log --merge --left-right --oneline ...HEAD   # 看造成冲突的两边提交
git diff --base <file>        # 查看共同祖先版本
git diff --ours <file>        # 查看当前分支版本
git diff --theirs <file>      # 查看被合并分支版本
git mergetool                 # 调起可视化三方工具（如 P4Merge、VS Code）
```

## ⚙️ 自定义合并驱动

通过 `.gitattributes` 为某类文件指定合并策略（如二进制文件取 ours、锁文件用 union），详见 [[书籍阅读/Pro Git/第8章 自定义Git/02-Git属性|8-02 Git 属性]]。

**🧠 自测（2 题）**

1. rerere 解决的是什么痛点？如何启用？
2. 冲突时想分别看"共同祖先 / 我方 / 对方"版本，用哪三个命令？

> [!quote]- 参考答案
> 1. 避免反复 merge/rebase 时重复解决同一冲突；`git config --global rerere.enabled true`。
> 2. `git diff --base`、`git diff --ours`、`git diff --theirs`（也可加 `--theirs` 的三点语法）。

🔗 **前置**：[[书籍阅读/Pro Git/第3章 Git分支/02-分支合并与冲突|3-02 合并与冲突]] ｜ **相关**：[[书籍阅读/Pro Git/第7章 Git工具/07-Reset解密与高级合并|07 Reset 解密与高级合并]]

⬅️ [[书籍阅读/Pro Git/第7章 Git工具/00-第7章导读.md|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/Pro Git/第7章 Git工具/09-调试子模块与凭证.md|09 调试子模块与凭证]] ➡️
