---
title: "01 · 使用 TS 的 JS 项目"
aliases:
  - TypeScript with JavaScript Projects
  - JS 项目渐进类型化
tags:
  - TypeScript
  - JavaScript
  - JSDoc
  - ts-check
source: https://ts.nodejs.cn/docs/handbook/intro-to-js-ts.html
category: JavaScript
order: 01
---

# 01 · 使用 TS 的 JS 项目

> [!abstract] 一句话概括
> 你**不必把项目改成 TypeScript** 也能享受 TS 的好处。TypeScript 的类型严格度是一条从低到高的**频谱**：纯 JS 推断 → JSDoc 补类型 → `// @ts-check` 开检查 → 完整 TS → `strict` TS。本篇带你从最轻的「编辑器工具支持」开始，一步步榨取类型价值。

> [!info] 本篇定位
> 「JavaScript」专题的开篇，面向**暂时不想或不需要迁移**到 TS 的 JS 开发者。它介绍 TS 能提供的五种严格级别，以及 JSDoc、`@ts-check`、`@ts-ignore` 等轻量手段。深入规则见 [[02-类型检查JS文件|类型检查 JS 文件]]，标签大全见 [[03-JSDoc参考资料|JSDoc 参考资料]]。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["JS 项目的类型严格度频谱"] --> B["① 仅 JS 推断<br/>编辑器工具支持"]
    A --> C["② JSDoc 增量类型化"]
    A --> D["③ // @ts-check<br/>启用错误检测"]
    A --> E["④ TypeScript 代码"]
    A --> F["⑤ strict 的 TS"]
    B --> B1["补全 / 跳转 / 重命名"]
    C --> C1["@type {number}"]
    D --> D1["jsconfig.json 批量"]
    D --> D2["@ts-nocheck 跳过"]
    D --> D3["@ts-ignore / @ts-expect-error"]
```

---

## 一、类型严格度的五级频谱

> [!question] 思考题
> 「要么全用 TS，要么全用 JS」是错觉吗？有没有中间地带，让我只花 20% 的力气拿到 80% 的类型好处？

有。官网列出五个级别，每一级都比上一级更安全，但**并非每个项目都需要最高级**：

| 级别 | 形态 | 获得的能力 |
| :--- | :--- | :--- |
| ① | 仅基于 JS 代码推断 | 编辑器补全、跳转、重构 |
| ② | 通过 JSDoc 增量类型化 | 补充推断不出的类型 |
| ③ | JS 文件中 `// @ts-check` | 在 JS 里启用错误检测 |
| ④ | TypeScript 代码 | 完整类型系统 |
| ⑤ | 启用 `strict` 的 TS | 最高安全级别 |

> [!important] 频谱思维
> 严格度是一个**逐级递进的光谱**，不是开关。你可以停在任意一级——停在①和②仍然是纯 JS 项目，不需要构建产物、不需要改文件扩展名。

---

## 二、级别①：使用 JavaScript 的 TypeScript

这一级指的是：你用一个**由 TypeScript 驱动的编辑器**，获得工具功能——自动补全、跳转到符号、以及重命名等重构工具。主页上列出了带 TS 插件的编辑器清单。

> [!tip] 解读
> 这可能是你每天都在用、却没意识到的能力：VS Code 里写 JS 时的智能补全和「转到定义」，底层正是 TypeScript 语言服务在支撑。你一行 TS 都没写，就已经在「使用 TS 了」。这是成本为零的一级。

---

## 三、级别②：用 JSDoc 提供类型提示

### 3.1 基本用法

在 `.js` 文件里，类型通常能被推断出来。当**推断不出来**时，可以用 JSDoc 语法指定。声明之前的 JSDoc 注释会用于设置该声明的类型：

```typescript
/** @type {number} */
var x;
 
x = 0; // OK
x = false; // OK?!
```

### 3.2 为什么最后一行「OK」

注意最后一行标了 `OK?!`。因为这一级**只提供类型提示，不做错误检查**——TS 知道 `x` 是 `number`，但不会阻止你赋 `false`。要让它变成错误，需要进入下一级。

> [!tip] 解读
> `@type {number}` 是给编辑器的提示：于是你鼠标悬停 `x` 会看到 number，调用相关方法时会有正确补全。但它目前是「建议」而非「强制」。JSDoc 支持的完整标签见 [[03-JSDoc参考资料|JSDoc 参考资料]]。

---

## 四、级别③：`// @ts-check`

### 4.1 开启错误检测

要让上一节最后一行真正报错，只需在 `.js` 文件**第一行**加 `// @ts-check`：

```typescript
// @ts-check
/** @type {number} */
var x;
 
x = 0; // OK
x = false; // Not OK
```

> [!important] 关键点
> `@ts-check` 把 TS 的类型检查带进了 JS 文件。加与不加，是「提示」与「强制」的分水岭。它与 `@type` 等 JSDoc 标签配合，构成了「不改扩展名也能获得类型安全」的核心方案。

### 4.2 批量与豁免

- 如果有很多 JS 文件要加检查，改用 **`jsconfig.json`**，一次性为整个项目启用；
- 想跳过某些文件，在文件里加 `// @ts-nocheck`；
- 某个具体错误你不同意，在**前一行**加 `// @ts-ignore` 或 `// @ts-expect-error` 忽略：

```typescript
// @ts-check
/** @type {number} */
var x;
 
x = 0; // OK
// @ts-expect-error
x = false; // Not OK
```

> [!warning] ignore 与 expect-error 的区别
> 两者都能压制下一行的错误，但语义不同：`@ts-ignore` 是「无视这行错误」；`@ts-expect-error` 是「我**预期**这行有错误」——如果这行后来没有错误了，TS 反而会报错提醒你删掉它。后者更严格，推荐优先使用。

---

## 五、级别④⑤：走向 TypeScript

频谱的后两级就是真正的 TS 代码：`④ TypeScript 代码` 和 `⑤ 启用 strict 的 TypeScript`。当你需要更强的类型保证时，才需要把 `.js` 改成 `.ts`，并逐步开启严格选项。这条迁移路径在 [[04-从JavaScript迁移|从 JavaScript 迁移]] 里有完整展开。

> [!tip] 何时该进阶
> 当 JSDoc 已难以表达复杂类型（深度泛型、条件类型），或团队需要严格的 `null` 检查等能力时，就是迁移到 `.ts` 的信号。
> 但那已超出「用 TS 的 JS 项目」的范畴，属于真正的 TypeScript 工程——此时建议系统学习 TS 语法再动手。

```mermaid
flowchart LR
    A["纯 JS<br/>编辑器补全"] -->|加 @type JSDoc| B["有类型提示"]
    B -->|加 @ts-check| C["有错误检查"]
    C -->|改 .ts + strict| D["完整类型安全"]
    style A fill:#e8f4f8
    style D fill:#e8f8e8
```

> [!tip] 下一步
> 想深入了解 TS 在 JS 文件里究竟如何推断类型（类属性、CommonJS、对象字面量等），请读 [[02-类型检查JS文件|类型检查 JS 文件]]。

---

## 📌 核心要点速查

| 级别 | 手段 | 效果 |
| :--- | :--- | :--- |
| ① 编辑器工具 | TS 驱动编辑器 | 补全 / 跳转 / 重构 |
| ② JSDoc | `/** @type {number} */` | 补充推断不出的类型 |
| ③ 检查 | `// @ts-check` | 启用错误检测 |
| 批量检查 | `jsconfig.json` | 整个项目开检查 |
| 跳过文件 | `// @ts-nocheck` | 单文件豁免 |
| 忽略单行 | `@ts-ignore` / `@ts-expect-error` | 压制特定行错误 |
| ④⑤ TS | `.ts` + `strict` | 完整类型安全 |

---

## ⚠️ 常见误区

> [!warning] 误区 1：想用 TS 就必须把文件改成 .ts
> 错。在①—③级，文件仍是纯 `.js`，靠编辑器和 JSDoc 就能拿到类型能力。

> [!warning] 误区 2：`@type` 注解本身会阻止错误赋值
> 不会。`@type` 只提供类型提示；要让错误真正报出来，必须加 `// @ts-check`（或 `jsconfig.json`）。

> [!warning] 误区 3：`@ts-ignore` 和 `@ts-expect-error` 完全一样
> 不一样。`@ts-expect-error` 要求该行**确实有错误**，否则会反过来报错；`@ts-ignore` 则无条件压制。推荐优先用 `@ts-expect-error`。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · 频谱

官网列出的类型严格度频谱中，最轻的一级是什么？它借钱什么实现？

> [!quote]- 答案与解析
> **答案：** 最轻的一级是「仅基于 JavaScript 代码推断的类型系统」，靠**由 TypeScript 驱动的编辑器**实现。
>
> 解析：你用 VS Code 写 JS 时的补全、跳转、重命名，底层都是 TS 语言服务提供的。这一级无需改文件、无需加注解，成本为零。

### 第 2 题 · JSDoc 提示

下面代码最后一行为什么在默认情况下不报错？

```typescript
/** @type {number} */
var x;
x = false; // OK?!
```

> [!quote]- 答案与解析
> **答案：** 因为这一级只做「类型提示」，不做「错误检查」。`@type` 让编辑器知道 `x` 是 number，但不会阻止赋 `false`。
>
> 解析：要让它报错，需要在文件第一行加 `// @ts-check`，把检查打开。

### 第 3 题 · 开启检查

如何让一个 JS 文件里的类型错误真正被检出？有哪两种粒度？

> [!quote]- 答案与解析
> **答案：** 在文件第一行加 `// @ts-check`；若要对整个项目批量启用，用 `jsconfig.json`。
>
> 解析：单文件用注释，多文件用配置。两者都是在不改 `.js` 扩展名的前提下启用类型检查。

### 第 4 题 · 忽略错误

`@ts-ignore` 与 `@ts-expect-error` 有什么区别？为什么更推荐后者？

> [!quote]- 答案与解析
> **答案：** `@ts-ignore` 无条件压制下一行错误；`@ts-expect-error` 表示「预期这行有错」，若该行后来没有错误，TS 会反过来报错提醒删除。
>
> 解析：`@ts-expect-error` 自带「过期检测」——代码修正后它会主动提醒你清理注释，避免遗留无用的压制，因此更安全、更推荐。

### 第 5 题 · 融会贯通

团队维护一个纯 JS 项目，暂时不想迁移到 TS，但希望逐步提升可靠性。请结合本篇的严格度频谱设计一个渐进方案，并说明每步用什么手段。

> [!quote]- 答案与解析
> **参考方案：**
>
> 1. **零成本起步**：确保团队用 TypeScript 驱动的编辑器（如 VS Code），立即获得补全、跳转、重命名——这是级别①。
> 2. **补类型提示**：对推断不出的地方加 JSDoc（如 `/** @type {number} */`），提升补全与文档性——级别②，详见 [[03-JSDoc参考资料|JSDoc 参考资料]]。
> 3. **开检查**：在关键文件加 `// @ts-check`，或用 `jsconfig.json` 对全项目启用，让错误真正报出来——级别③。
> 4. **精细控制**：个别不同意的错误用 `@ts-expect-error`（优于 `@ts-ignore`）；暂不检查的文件用 `@ts-nocheck` 豁免。
> 5. **深入规则**：遇到类型推断的疑难（类属性、CommonJS、对象字面量），参考 [[02-类型检查JS文件|类型检查 JS 文件]]。
> 6. **按需再进阶**：当收益足够、条件成熟时，再考虑逐文件改 `.ts` 并开启 `strict`——级别④⑤，见 [[04-从JavaScript迁移|从 JavaScript 迁移]]。
>
> 核心思想：**严格度是频谱，按项目承受度逐级推进，不必一步到位。**

---

> [!success] 完成本篇！
> 下一篇推荐阅读 [[02-类型检查JS文件|02 · 类型检查 JS 文件]]，深入了解 TS 在 JS 文件里的具体推断规则——类属性、构造函数、CommonJS、对象字面量等差异。
