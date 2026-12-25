---
title: 04 打包文件与refspec
tags: [Git, 读书总结, packfile, refspec]
book: Pro Git (2nd Edition)
chapter: 10
section: 04
doc_snapshot: Git v2.55.0 (2026-12-25 核对)
---

# 04 · 打包文件与refspec

> [!quote] 一句话核心
> packfile 把松散对象压成增量以节省空间；refspec 则定义"本地引用 ↔ 远程引用"的映射规则，决定 fetch/push 到底同步哪些分支。

[[书籍阅读/Pro Git/第10章 Git内部原理/00-第10章导读.md|🏠 本章导读]] ｜ 上一篇 [[书籍阅读/Pro Git/第10章 Git内部原理/03-Git引用.md|03 Git引用]] ｜ 下一篇 [[书籍阅读/Pro Git/第10章 Git内部原理/05-传输协议与环境变量.md|05 传输协议与环境变量]]

---

## 📦 Packfile 与增量压缩

```bash
git gc                       # 打包松散对象、清理不可达对象、压缩引用
git count-objects -v         # 查看松散对象与 pack 数量
git verify-pack -v .git/objects/pack/*.idx | tail -5
```

Git 先对内容相似的对象做 **delta 压缩**（只存相对另一对象的差异），再用 zlib 压缩成 `.pack` + 索引 `.idx`；因此"存快照"并不会比"存差异"臃肿多少，却换来了随机访问的 O(1) 速度。

> [!tip] 为什么快照仍然高效
> 提交之间大多数文件没变，tree 与 blob 哈希直接复用；变化的文件也常与历史版本相似，在 packfile 里被 delta 压缩。

## 🔗 Refspec 语法

```text
+<src>:<dst>
```

- `src`：本地引用；`dst`：远程引用；`+` 表示允许非快进更新（强推）。
- 例：`git push origin main:main`；`git push origin main:release` 把本地 main 推成远端 release。
- 例：`+refs/heads/*:refs/remotes/origin/*` 是 clone 默认抓取配置（见 `.git/config` 的 `[remote "origin"] fetch`）。

```bash
git config --get-all remote.origin.fetch
git fetch origin refs/heads/dev:refs/remotes/origin/dev   # 手动指定映射
git push origin :old-branch      # src 为空 = 删除远程分支
```

| 场景 | refspec |
| :--- | :--- |
| 默认抓取全部分支 | `+refs/heads/*:refs/remotes/origin/*` |
| 只抓某个分支 | `+refs/heads/main:refs/remotes/origin/main` |
| 删除远程分支 | `:refs/heads/old` |
| 推送标签 | `refs/tags/*:refs/tags/*` |

**🧠 自测（3 题）**

1. packfile 如何在"存快照"的前提下控制体积？
2. refspec `+src:dst` 中的 `+` 与空 `src` 分别表示什么？
3. 如何把本地 `dev` 推成远端的 `release` 分支？

> [!quote]- 参考答案
> 1. 未变对象直接复用，相似对象在打包时做 delta 增量压缩 + zlib，再配合定期 gc 清理不可达对象。
> 2. `+` 允许非快进覆盖（强推）；空 src 表示删除 dst 引用。
> 3. `git push origin dev:release`。

🔗 **前置**：[[书籍阅读/Pro Git/第10章 Git内部原理/02-Git对象|02 Git 对象]] ｜ **相关**：[[书籍阅读/Pro Git/第4章 服务器上的Git/01-协议选型|4-01 协议选型]]

⬅️ [[书籍阅读/Pro Git/第10章 Git内部原理/00-第10章导读.md|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/Pro Git/第10章 Git内部原理/05-传输协议与环境变量.md|05 传输协议与环境变量]] ➡️
