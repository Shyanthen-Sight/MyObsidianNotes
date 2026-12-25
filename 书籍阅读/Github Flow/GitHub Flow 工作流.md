---
title: GitHub Flow 工作流 · 总结速查
source: GitHub Docs · GitHub flow
tags: [Git, 分支模型, GitHub Flow, 工作流, cheatsheet]
doc_snapshot: GitHub Docs 现行版（2026-12-25 核对）
---

# GitHub Flow 工作流 · 总结速查

> [!quote] 一句话核心
> **只有一条长期分支（默认分支，通常是 `main`），它永远保持可部署；任何改动都从 `main` 分出短命分支，用 Pull Request 完成讨论、审查与自动化检查，合并回 `main` 后立即部署，随后删除分支。**

📖 对照阅读：[[书籍阅读/Git Flow/总结|Git Flow 分支模型 · 总结速查]] ｜ [[书籍阅读/Pro Git/第3章 Git分支/03-分支管理与工作流|Pro Git · 分支管理与工作流]] ｜ [[书籍阅读/Pro Git/第6章 GitHub/02-参与项目与Pull Request|Pro Git · 参与项目与 Pull Request]]

---

## 🗺️ 全景流程（六步闭环）

```mermaid
flowchart LR
    M["main<br/>默认分支<br/>永远可部署"]
    M -->|"1 · 从最新 main 分出"| B["short-lived branch<br/>increase-test-timeout"]
    B -->|"2 · 小步提交并推送<br/>一次一个完整改动"| C["commits"]
    C -->|"3 · 尽早开 PR<br/>Draft PR 可提前求反馈"| PR["Pull Request<br/>讨论 / Review / CI 检查"]
    PR -->|"4 · 处理评审意见<br/>继续 push，PR 自动更新"| PR
    PR -->|"5 · 审批 + 检查通过<br/>合并回 main"| M
    M -->|"6 · 立即部署<br/>并删除已合并分支"| D["生产环境 ✅"]
    M -.->|"线上故障同样走 1→5<br/>没有 hotfix 分支"| B
```

> [!info] 记住这张图就够了
> GitHub Flow 的全部规则可以压缩成一句话：**`main` 是唯一的主线，PR 是唯一的入口，合并即发布。** 没有 `develop`、没有 `release-*`、没有 `hotfix-*`。

## 📋 六步流程速查

| 步骤 | 官方口径 | 关键动作 | 常见失误 |
| :-: | :--- | :--- | :--- |
| 1 | Create a branch | 从最新 `main` 分出，取**简短、描述性**名字（如 `increase-test-timeout`、`add-code-of-conduct`） | 分支长期不合并、从旧分支分出、命名只有 `fix1` |
| 2 | Make changes | 在分支上改、提交、推送；**每个提交包含一个独立完整的改动**，写清 commit message | 把重构、加测试、改配置混成一个大提交，回滚时无法拆分 |
| 3 | Create a pull request | 尽早开 PR（未完工可用 Draft PR）；写清"改了什么、解决什么问题"，关联 Issue、附截图/表格 | 憋到全部做完才开 PR，方向错了返工 |
| 4 | Address review comments | 回应行级评论与建议，继续提交并推送，PR 会自动更新；同时跑通 CI 状态检查 | 只回复"已改"不推送、无视失败的检查 |
| 5 | Merge your pull request | 满足审批数与分支保护要求后合并；有冲突先解决 | 跳过 Review 直接强推 `main` |
| 6 | Delete your branch | 合并后删掉分支，避免误用旧分支；PR 与提交历史会永久保留，需要时可恢复 | 分支堆积几十个，分不清哪些已上线 |

## 🔒 四条铁律

1. **`main` 永远可部署**：任何时刻 checkout `main` 都能安全上线，所以合并前必须通过 CI、Review，且合并后立刻部署（或至少具备随时部署的能力）。
2. **一组不相关改动 = 一条分支**：官方明确建议把互不相关的变更拆成不同分支，避免一个改动卡住拖累其他改动，也方便评审与回滚。
3. **PR 是协作与质量门禁，不只是"申请合并"**：讨论在 PR 里留痕，自动化检查（构建、测试、Lint）挂在 PR 上；通过分支保护（Branch protection rules）强制要求审批数与状态检查通过才能合并。
4. **紧急修复不另开通道**：线上出错照样从 `main` 分出分支 → PR → 评审/CI → 合并 → 部署。流程不打折，只压缩耗时；这是它与 Git Flow 最本质的区别。

## 💻 配套命令清单

```bash
# 1. 同步主线并分出短命分支
git switch main
git pull --ff-only
git switch -c increase-test-timeout

# 2. 小步提交并推送（现代写法，Git 2.23+）
git add <files>
git commit -m "fix: increase test timeout to 30s"
git push -u origin increase-test-timeout

# 3~4. 用 GitHub CLI 开 PR、关联 Issue、草稿模式
gh pr create --draft --fill            # 未完工，先求反馈
gh pr create --title "fix: increase test timeout" --body "Closes #123"
gh pr checks                           # 查看 CI 状态
git push                               # 回应评审后继续推送，PR 自动更新

# 5~6. 合并并清理分支（GitHub 上通常用网页按钮）
gh pr merge --squash --delete-branch
git switch main && git pull --ff-only
git branch -d increase-test-timeout
```

> [!tip] 三种合并方式怎么选
> | 方式 | 效果 | 适用 |
> | :--- | :--- | :--- |
> | **Squash and merge** | 整个 PR 压成 `main` 上的一个提交 | 最贴合 GitHub Flow：每次 PR = 一个可独立回滚的发布单元，历史干净 |
> | **Rebase and merge** | 逐个提交线性重放到 `main`，不产生合并提交 | 分支commit 本身干净、希望保留细粒度提交时 |
> | **Create a merge commit** | 保留分叉与合并结构 | 需要严格保留 PR 边界与完整上下文时 |
>
> 团队只需固定选一种即可，不要混用；无论哪种，`--delete-branch` 都建议开启。

## ⚖️ 与 Git Flow 对照

| 维度 | GitHub Flow | [[书籍阅读/Git Flow/总结\|Git Flow]] |
| :--- | :--- | :--- |
| 长期分支 | **1 条**（`main`） | **2 条**（`master` + `develop`） |
| 辅助分支 | 只有短命主题分支 | 功能 / 发布 / 修补三类 |
| 发版节奏 | 持续交付，合并即部署 | 按版本发版，打 tag、维护多版本 |
| 线上抢修 | 从 `main` 分分支走同一套 PR | 独立 `hotfix-*` 分支，双线回流 |
| 历史形态 | 线性为主（推荐 squash） | `--no-ff` 保留合并团，便于整体回滚 |
| 流程成本 | 轻，规则少 | 重，规则严格 |
| 适用场景 | Web 应用、SaaS、文档、站点策略 | 有版本号、需同时维护多个线上版本的软件 |

> [!quote] 作者本人的建议
> Vincent Driessen 在 2020 年对 Git Flow 的补充里明确写道：做持续交付 / Web 应用、不维护多个线上版本时，改用更简单的 **GitHub flow**，别硬套 Git Flow。详见 [[书籍阅读/Git Flow/总结|Git Flow 总结速查]] 末尾"2020 作者反思"。

## 🎯 适用场景

- ✅ **适合**：Web 应用、SaaS、持续交付团队、开源项目协作、文档与配置仓库（GitHub 自用 GitHub Flow 管理 `docs`、`site-policy`、`roadmap`）。
- ❌ **不太适合**：需要同时维护多个线上大版本、发版窗口固定、上线前需长时间集成测试或审批的软件——这类场景更适合 Git Flow 或带 `release` 分支的变体。
- 🔧 **前提**：必须有可靠的自动化测试与部署流水线。没有 CI 又要求 `main` 永远可部署，流程会退化成"靠人肉祈祷"。

## 🔍 口径核对（经典版 vs 现行官方文档）

> [!info] 2026-12-25 核对 GitHub Docs
> - **步骤数仍是 6 步，但内容有调整**：早期经典指南（guides.github.com/introduction/flow）的六步是「建分支 → 加提交 → 开 PR → 讨论评审 → **部署** → 合并」；现行 [GitHub Docs](https://docs.github.com/en/get-started/using-github/github-flow) 改为「建分支 → 做改动 → 开 PR → 处理评审 → 合并 → **删除分支**」，把「部署」从流程步骤中移出，交给各仓库的 CI/CD 自行定义（实践上仍常做「合并即部署」），并显式强调合并后删分支。
> - **默认分支名**：早期称 `master`，现统一称 **default branch**（GitHub 新建仓库默认 `main`）；规则针对的是"默认分支"，不绑定具体名字。
> - **Draft PR**：未完工即可开 PR 求早期反馈，是官方明确推荐的用法。
> - **分支保护**：审批数、状态检查、禁止直接 push 到默认分支，均由仓库设置强制，而非靠自觉。
> - **工具无关**：Web 界面、命令行、GitHub CLI（`gh`）、GitHub Desktop 都能完整走完六步。

## 🕳️ 常见坑

| 坑 | 后果 | 对策 |
| :--- | :--- | :--- |
| 分支活了几周 | 与 `main` 严重分叉，合并冲突成山 | 一天内合并，大功能拆小 PR，必要时用 Draft PR 分段 |
| 开 PR 前不做 self-review | 明显错误浪费评审者时间 | 先看 diff，跑通本地测试与 CI 再标记 ready |
| PR 里塞入无关改动 | 审查慢、回滚牵连 | 一分支一主题，需求拆不开就用特性开关（Feature Flag） |
| 合并后不部署 | `main` 与生产环境脱节，"随时可部署"失效 | 合并触发自动部署；不能立即上线的改动先别合并 |
| 直接改 `main` | 绕过审查与 CI，破坏铁律 | 开启分支保护 + 要求 PR 与状态检查 |

## 🧠 自测（4 题）

1. GitHub Flow 有几条长期分支？线上紧急故障该怎么处理？
2. 为什么说"每个提交包含一个独立完整的改动"很重要？
3. 经典版与现行 GitHub Docs 的六步流程差异是什么？
4. 团队采用 GitHub Flow 前，最需要补齐的基础设施是什么？

> [!quote]- 参考答案
> 1. 只有 1 条（默认分支 `main`）。紧急故障同样从 `main` 分出短命分支 → 开 PR → 评审与 CI → 合并 → 部署，不设独立 hotfix 分支，只是压缩耗时。
> 2. 出问题时能按提交粒度精准 `revert` 或挑拣，不必把重构、测试、配置一起回滚；评审者也更容易看懂改动意图。
> 3. 经典版把「部署」列为第 5 步、没有「删分支」；现行 Docs 把部署交给仓库 CI/CD 自定义，改为「合并后删除分支」，并强调 Draft PR 与分支保护。
> 4. 自动化测试与部署流水线（CI/CD），以及默认分支的分支保护规则；否则无法保证 `main` 永远可部署。

---

🔗 **相关**：[[书籍阅读/Git Flow/总结|Git Flow 总结速查]] ｜ [[书籍阅读/Pro Git/第3章 Git分支/03-分支管理与工作流|Pro Git · 分支管理与工作流]] ｜ [[书籍阅读/Pro Git/第3章 Git分支/05-变基与合并之争|Pro Git · 变基与合并之争]] ｜ [[书籍阅读/Pro Git/第5章 分布式Git/01-分布式工作流|Pro Git · 分布式工作流]] ｜ [[书籍阅读/Pro Git/第6章 GitHub/02-参与项目与Pull Request|Pro Git · 参与项目与 Pull Request]]

📎 **官方资料**：[GitHub Docs · GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow) ｜ [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
