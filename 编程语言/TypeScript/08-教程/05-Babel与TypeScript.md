---
title: "05 · Babel 与 TypeScript"
aliases:
  - Babel with TypeScript
  - Babel + tsc 混合工作流
tags:
  - TypeScript
  - 教程
  - Babel
  - 构建工具
source: https://ts.nodejs.cn/docs/handbook/babel-with-typescript.html
category: 教程
order: 05
---

# 05 · Babel 与 TypeScript

> [!abstract] 一句话概括
> 当项目已经有一套 Babel 构建链时，不必让 `tsc` 完全接管转译。更实用的做法是**分工**：让 Babel 负责把 TS 转成 JS（快、兼容现有流水线），让 `tsc` 专职做**类型检查**和**生成 `.d.ts`**——这就是「Babel 转译 + tsc 检查」的混合模式。

> [!info] 本篇定位
> 一篇关于**构建工具选型**的简短指南，面向已经在用 Babel、又想引入 TypeScript 的项目。它回答一个具体问题：「TS 转 JS 到底该用 `tsc` 还是 Babel？」并给出混合方案的关键配置。可与 [[04-从JavaScript迁移|从 JavaScript 迁移]] 串联阅读，理解构建链在整个迁移中的位置。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["TS 转 JS 用什么?"] --> B{"构建输出是否与源码<br/>基本一致?"}
    B -->|是| C["用 tsc<br/>转译 + 检查一把梭"]
    B -->|否, 需多输出管道| D["混合模式"]
    D --> E["Babel<br/>@babel/preset-typescript<br/>负责转译"]
    D --> F["tsc<br/>负责类型检查 + .d.ts"]
    E --> G["优点: 复用现有管道<br/>JS 触发更快"]
    F --> H["补齐 Babel 的两大缺口<br/>类型检查 / 声明文件"]
    H --> I["关键配置<br/>declaration + emitDeclarationOnly<br/>+ isolatedModules"]
```

---

## 一、选型：tsc 还是 Babel？

> [!question] 思考题
> 同样是「把 TypeScript 变成 JavaScript」，为什么会有两种工具？什么情况下该用哪个？

官网开篇就说，这个问题很多时候答案是「视情况而定」，或者「已经有人替你决定了」——如果你用的是现成框架（tsdx、Angular、NestJS，或入门指南里提到的框架），构建决策框架已经帮你做好了。

但如果没有框架替你决定，官网给了一条**启发式判断准则**：

| 你的情况 | 推荐方案 |
| :--- | :--- |
| 构建输出大部分和源输入文件一样 | 用 `tsc` |
| 需要一个有多种潜在输出的构建管道 | Babel 转译 + `tsc` 类型检查 |

> [!important] 判断的关键
> 不是「哪个更好」，而是「你的构建输出和输入是否一一对应」。一一对应 → `tsc` 简单直接；需要复杂管道、多元输出 → Babel 更灵活。

### 1.1 两种方案速览

| 维度 | 纯 tsc | Babel 转译 + tsc 检查 |
| :--- | :--- | :--- |
| 转译速度 | 较慢（含类型分析） | 快（只擦除类型） |
| 类型检查 | 内建 | 需额外跑 tsc |
| 生成 `.d.ts` | 内建 | 需 tsc 补 |
| 复用现有管道 | 需改造 | 可原样复用 |
| 适合场景 | 简单项目 / 库 | 大型项目 / 多输出 |

> [!tip] 一句话记忆
> `tsc` 是「全能选手」，一把梭但慢；Babel 是「专精转译的快枪手」，快但缺类型能力和声明产出，需要 `tsc` 补位。

---

## 二、混合模式的动机

混合模式常见于**从 JS 代码库移植过来、已有构建基础设施**的项目。

### 2.1 它是什么

这是一种分工协作的技术：

- **Babel**：用 `@babel/preset-typescript` 生成 `.js` 文件；
- **TypeScript**：专职做**类型检查**和 **`.d.ts` 文件生成**。

```mermaid
flowchart LR
    A["TS 源码"] --> B["@babel/preset-typescript"]
    A --> C["tsc --noEmit 风格的检查"]
    B --> D["JS 产物<br/>走既有构建管道"]
    C --> E["类型错误报告"]
    C --> F[".d.ts 声明文件"]
```

### 2.2 为什么吸引人

> [!tip] 解读
> 官网上说得很直白：Babel **不会对你的代码做类型检查**，因此更有可能拥有**更快的 JS 触发（transpile）时间**。翻译过来就是——Babel 只做「语法擦除」（把类型标注删掉），不做「语义分析」，所以快。对于大型项目，这能显著改善热更新、构建启动的体验。同时，你还能继续复用现有的 Babel 插件生态和管道配置。

---

## 三、Babel 的两个缺口

天下没有免费的午餐。Babel 的「快」来自它不做类型分析，而这恰好带来两个硬伤。

### 3.1 缺口一：转译时不做类型检查

> [!warning] 错误会悄悄溜进生产
> Babel 在把 TS 转成 JS 的过程中**不进行类型检查**。这意味着编辑器里没发现的类型错误，可能神不知鬼不觉地进入生产代码。

Babel 的转译本质上是「删除类型注解」，它不理解 `string` 和 `number` 的区别，自然也发现不了 `const x: number = "oops"` 这类错误。

### 3.2 缺口二：无法生成 .d.ts

Babel 也**无法为你的 TypeScript 创建 `.d.ts` 文件**。如果你的项目是一个库（library），这会让使用者很难受——他们拿不到类型信息，只能当成 any 用。

> [!important] 两个缺口指向同一个解法
> 类型检查和 `.d.ts` 生成，恰好都是 `tsc` 的看家本领。所以混合模式的思路就是：**Babel 负责它擅长的转译，`tsc` 来补这两个缺口**。声明文件的重要性可参见 [[01-声明文件介绍|声明文件介绍]]。

---

## 四、用 tsc 补齐：关键配置

要解决上面的缺口，你需要设置一个命令，用 `tsc` 对项目做类型检查。这通常意味着：**把一部分 Babel 配置复制成对应的 `tsconfig.json`**，并确保启用以下标志。

官网给出的核心配置：

```typescript
"compilerOptions": {
  // Ensure that .d.ts files are created by tsc, but not .js files
  "declaration": true,
  "emitDeclarationOnly": true,
  // Ensure that Babel can safely transpile files in the TypeScript project
  "isolatedModules": true
}
```

### 4.1 三个标志的作用

| 标志 | 作用 | 为什么需要 |
| :--- | :--- | :--- |
| `declaration: true` | 让 `tsc` 生成 `.d.ts` | 补上 Babel 无法生成声明文件的缺口 |
| `emitDeclarationOnly: true` | 只输出 `.d.ts`，不输出 `.js` | JS 交给 Babel，避免 `tsc` 重复产出 |
| `isolatedModules: true` | 保证每个文件能被独立转译 | 让 Babel 安全地逐文件转译 TS |

> [!tip] 逐条解读
> - **`declaration` + `emitDeclarationOnly`**：这一对组合的意图非常明确——`tsc` 只负责产出类型声明，JS 产物完全交给 Babel。这样两者职责清晰，不会互相覆盖。
> - **`isolatedModules`**：Babel 是**逐个文件**转译的，它看不到整个项目的类型全貌。有些 TS 写法（如常量枚举 `const enum`、某些类型重导出）依赖跨文件信息，Babel 处理不了。`isolatedModules: true` 会让 `tsc` 主动禁止这些「不安全」的写法，从而**保证 Babel 能安全转译**。它相当于一道「兼容性护栏」。
>
> 官网还提示可进一步了解 `isolatedModules` 以及 `declaration`/`emitDeclarationOnly` 的更多细节。相关迁移背景见 [[04-从JavaScript迁移|从 JavaScript 迁移]]。

### 4.2 为什么 `const enum` 会被禁

`const enum` 的成员值会在编译时被**内联**到使用处，这需要编译器看到定义和使用的两个文件：

```typescript
// a.ts
export const enum Direction { Up, Down }

// b.ts
import { Direction } from "./a";
const d = Direction.Up;   // 编译后直接变成 0，b.ts 无需认识 Direction
```

> [!warning] Babel 看不到 `a.ts`
> Babel 逐文件转译 `b.ts` 时并不知道 `Direction.Up` 等于 `0`，无法内联，只能保留对 `Direction` 的引用，运行时就可能出错。`isolatedModules` 让 `tsc` 直接禁止这类写法，从源头消除隐患——这正是「护栏」的意义。

---

## 📌 核心要点速查

| 要点 | 一句话 | 关键标志/工具 |
| :--- | :--- | :--- |
| 选型准则 | 输出像源码就用 tsc | — |
| 复杂管道 | 多输出用混合模式 | Babel + tsc |
| Babel 职责 | 快速转译、复用管道 | `@babel/preset-typescript` |
| tsc 职责 | 类型检查 + 生成声明 | `declaration` |
| 不产 JS | JS 交给 Babel | `emitDeclarationOnly` |
| 转译护栏 | 保证逐文件安全转译 | `isolatedModules` |
| 主要代价 | 转译期不查类型 | 错误可能漏到生产 |

---

## ⚠️ 常见误区

> [!warning] 误区 1：用了 Babel 就等于做了类型检查
> 错。Babel 只做语法擦除，不做语义类型检查。必须额外跑一次 `tsc` 来检查类型。

> [!warning] 误区 2：混合模式里 tsc 也要输出 JS
> 不对。JS 由 Babel 产出，`tsc` 应设 `emitDeclarationOnly: true` 只输出 `.d.ts`。两者重复产 JS 只会导致混乱。

> [!warning] 误区 3：`isolatedModules` 是可有可无的优化
> 不是。它是 Babel 能安全转译 TS 的前提——禁止那些依赖跨文件信息的写法。少了它，某些 TS 特性会被 Babel 静默地错误处理。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · 选型

一个项目的构建输出基本就是源文件一一对应转译后的 JS，没有复杂的多输出管道。按官网的启发式准则，应该优先选哪个工具？

> [!quote]- 答案与解析
> **答案：优先用 `tsc`。**
>
> 解析：官网准则第一条——「构建输出大部分和源输入文件一样，用 tsc」。这种情况下 `tsc` 一把梭就能同时完成转译和类型检查，无需引入 Babel 增加复杂度。

### 第 2 题 · Babel 局限

为什么在库（library）项目里，单纯用 Babel 转译 TS 会有麻烦？

> [!quote]- 答案与解析
> **答案：** 因为 Babel 无法生成 `.d.ts` 文件，库的使用者拿不到类型信息。
>
> 解析：库的消费者依赖 `.d.ts` 来获得补全和类型检查。Babel 只擦除类型、不产出声明文件，所以库项目必须让 `tsc` 以 `declaration: true`、`emitDeclarationOnly: true` 补上这一步。

### 第 3 题 · 配置作用

在混合模式中，为什么同时设置 `declaration: true` 和 `emitDeclarationOnly: true`？

> [!quote]- 答案与解析
> **答案：** `declaration: true` 让 `tsc` 生成 `.d.ts`；`emitDeclarationOnly: true` 让它**只**生成 `.d.ts`、不生成 `.js`。
>
> 解析：JS 产物由 Babel 负责，`tsc` 若再输出 JS 就重复了。两个标志组合起来，精确表达了「tsc 只出声明文件」的职责边界。

### 第 4 题 · isolatedModules

`isolatedModules: true` 在混合模式里扮演什么角色？为什么 Babel 需要它？

> [!quote]- 答案与解析
> **答案：** 它是一道「转译安全护栏」，禁止那些依赖跨文件类型信息的 TS 写法（如 `const enum`、某些类型重导出），保证每个文件能被 Babel 独立转译。
>
> 解析：Babel 逐文件工作，看不到项目全貌。像 `const enum` 这种需要编译器跨文件内联的写法，Babel 处理不了。`isolatedModules` 让 `tsc` 主动禁止它们，从而让 Babel 的转译结果安全、正确。

### 第 5 题 · 融会贯通

你接手一个从 JS 迁移来的大型项目，已有成熟的 Babel 管道（含一堆自定义插件）。团队想引入 TS 的类型安全，又不想推翻现有构建。请设计一套方案，说明分工、配置与代价。

> [!quote]- 答案与解析
> **参考方案：**
>
> 1. **分工**：保留 Babel 管道，安装 `@babel/preset-typescript` 由它负责 TS → JS 转译，复用现有插件与多输出能力。
> 2. **补类型检查**：另配一份 `tsconfig.json`（把相关 Babel 配置对应过去），跑一次 `tsc` 做类型检查，抓住编辑器没发现的漏网错误。
> 3. **补声明文件**：若项目是库，在同一份 `tsconfig` 里设 `declaration: true` + `emitDeclarationOnly: true`，让 `tsc` 只产 `.d.ts`，供消费者使用。
> 4. **加护栏**：设 `isolatedModules: true`，禁止 `const enum` 等不安全写法，确保 Babel 能逐文件正确转译。
> 5. **权衡代价**：接受「Babel 转译期不查类型」的代价，用 CI 中强制跑 `tsc` 来兜底，避免错误溜进生产。
>
> 核心思想：**让每个工具做它最擅长的事——Babel 管转译速度与管道复用，tsc 管类型安全与声明产出。**

---

> [!success] 完成本篇！
> 下一篇推荐阅读 [[01-声明文件介绍|01 · 声明文件介绍]]，正式进入 `.d.ts` 的世界，理解类型声明是如何为 JS 库提供 TypeScript 支持的。
