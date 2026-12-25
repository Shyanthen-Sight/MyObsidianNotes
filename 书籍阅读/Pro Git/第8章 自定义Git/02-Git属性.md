---
title: 02 Git属性
tags: [Git, 读书总结, gitattributes]
book: Pro Git (2nd Edition)
chapter: 8
section: 02
doc_snapshot: Git v2.55.0 (2026-12-25 核对)
---

# 02 · Git属性

> [!quote] 一句话核心
> .gitattributes 按路径声明"Git 该如何对待这类文件"：换行转换、二进制判定、diff/合并驱动、clean/smudge 过滤器，是跨平台协作与大型文件管理的开关。

[[书籍阅读/Pro Git/第8章 自定义Git/00-第8章导读.md|🏠 本章导读]] ｜ 上一篇 [[书籍阅读/Pro Git/第8章 自定义Git/01-Git配置.md|01 Git配置]] ｜ 下一篇 [[书籍阅读/Pro Git/第8章 自定义Git/03-Git钩子与强制策略.md|03 Git钩子与强制策略]]

---

## 📄 基本语法

```gitattributes
* text=auto                # 自动识别文本，仓库内统一 LF
*.sh text eol=lf           # 强制检出 LF
*.bat text eol=crlf        # 强制检出 CRLF
*.png binary               # 二进制：不做 diff、不做换行转换
*.zip -diff -merge         # 不显示文本 diff、不做自动合并
*.md diff=markdown         # 用自定义 diff 驱动
*.pbxproj merge=union      # 合并时保留双方行（Xcode 工程文件常用）
```

检查某个文件实际生效的属性：`git check-attr text eol -- path/to/file`。

## 🧼 clean / smudge 过滤器

![[书籍阅读/Pro Git/第8章 自定义Git/img/图8-2-检出时执行smudge过滤器.webp|460]]

*图 8.2　检出时执行smudge过滤器（原书插图）*

*smudge：检出（checkout）时把仓库内容转换成本地工作区需要的形式。*

![[书籍阅读/Pro Git/第8章 自定义Git/img/图8-3-暂存时执行clean过滤器.webp|460]]

*图 8.3　暂存时执行clean过滤器（原书插图）*

*clean：暂存（add）时把工作区内容转换成要存入仓库的规范形式。*

```bash
git config --global filter.crypt.clean "openssl enc -aes-256-cbc ..."
git config --global filter.crypt.smudge "openssl enc -d -aes-256-cbc ..."
git config --global filter.crypt.required true
```

在 `.gitattributes` 中绑定：`*.secret filter=crypt`。

> [!warning] 过滤器 ≠ 加密密钥管理
> 过滤器脚本必须**在所有协作者机器上可用**，且密钥不能写进脚本；否则别人 clone 后无法正确检出。生产场景更推荐专门的密钥管理（SOPS、Vault、git-crypt）。

![[书籍阅读/Pro Git/第8章 自定义Git/img/图8-1-P4Merge差异工具.webp|460]]

*图 8.1　P4Merge差异工具（原书插图）*

*外部差异工具（如 P4Merge）可通过 `difftool`/`mergetool` 集成，与属性中的 `diff=<driver>` 配合。*

**🧠 自测（3 题）**

1. `text=auto` 与 `eol=lf` 分别解决什么？
2. clean 与 smudge 分别在什么时候执行？
3. 如何查看某个路径实际生效的属性？

> [!quote]- 参考答案
> 1. `text=auto` 让 Git 自动判定文本文件并在仓库内统一存 LF；`eol=lf` 强制工作区检出也用 LF。
> 2. clean 在 `git add`（工作区 → 索引）时执行；smudge 在检出（仓库 → 工作区）时执行。
> 3. `git check-attr <attr> -- <path>`。

🔗 **前置**：[[书籍阅读/Pro Git/第8章 自定义Git/01-Git配置|01 Git 配置]] ｜ **相关**：[[书籍阅读/Pro Git/第7章 Git工具/08-Rerere与合并策略|7-08 自定义合并驱动]]

⬅️ [[书籍阅读/Pro Git/第8章 自定义Git/00-第8章导读.md|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/Pro Git/第8章 自定义Git/03-Git钩子与强制策略.md|03 Git钩子与强制策略]] ➡️
