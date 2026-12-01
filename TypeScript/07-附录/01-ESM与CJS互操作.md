---
title: "01 · ESM 与 CJS 互操作"
aliases:
  - ESM/CJS Interop
  - ESM与CommonJS互操作
tags:
  - TypeScript
  - 附录
  - ESM与CJS
  - esModuleInterop
source: https://ts.nodejs.cn/docs/handbook/modules/appendices/esm-cjs-interop.html
category: 附录
order: 01
---

# 01 · ESM 与 CJS 互操作

> [!abstract] 一句话概括
> 这篇讲一个「历史遗留的烂摊子」：ESM 和 CJS 本不该互相认识，但现实逼着它们共存，于是转译器、打包器、Node.js 各自发明了一套互操作规则，彼此还不一致。你会搞懂 `__esModule` 标志、`esModuleInterop`、`allowSyntheticDefaultImports` 到底在解决什么，以及为什么「从转译代码无缝迁移到原生 ESM」其实是个伪命题。

> [!info] 本篇定位
> 官网模块文档的**附录**，深入理论/参考都讲不清楚的复杂主题。它更像一部「考古报告」——顺着时间线还原每个方案为什么出现、解决什么、又埋下什么坑。
>
> 前置：建议先读 [[02-模块理论|模块理论]]（宿主、输出格式、互操作三分类）和 [[02-模块参考|模块参考]]（各 module 选项）。本篇聚焦「为什么」，配置怎么做看 [[01-选择编译器选项|选择编译器选项]]。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["2015: ESM 标准化<br/>但运行时还不支持"] --> B["转译器把 ESM 降级成 CJS"]
    B --> C["合规性问题:<br/>import * 不能是函数"]
    C --> D["各转译器约定:<br/>__esModule 标志"]
    D --> E["allowSyntheticDefaultImports<br/>只改类型检查"]
    E --> F["esModuleInterop<br/>TS 2.7: 检查+输出一致"]
    F --> G["Node.js v12 支持 ESM"]
    G --> H["三大坑"]
    H --> H1["双重默认问题"]
    H --> H2["命名导出不可靠"]
    H --> H3["require ESM 受限"]
    F --> I["结论: 用对 module<br/>+ 启用 esModuleInterop"]
```

---

## 一、问题的起点：一个转译器的困境

想象现在是 2015 年，你在写一个 **ESM → CJS 转译器**。没有规范告诉你该怎么做，你手里只有：ESM 之间如何交互的规范、CJS 之间交互的知识，以及解决问题的能力。

考虑一个导出的 ES 模块：

```typescript
export const A = {};
export const B = {};
export default "Hello, world!";
```

默认导出本质就是「名字叫 default 的命名导出」，所以似乎只能这么转：

```typescript
exports.A = {};
exports.B = {};
exports.default = "Hello, world!";
```

导入端也一一对应：

```typescript
import hello, { A, B } from "./module";
console.log(hello, A, B);

// transpiles to:

const module_1 = require("./module");
console.log(module_1.default, module_1.A, module_1.B);
```

命名空间导入也能对应：

```typescript
import * as mod from "./module";
console.log(mod.default, mod.A, mod.B);

// transpiles to:

const mod = require("./module");
console.log(mod.default, mod.A, mod.B);
```

### 1.1 合规性问题浮现

到这儿都好，但有个死结：**没法写出一个 ESM 导出，让 `exports` 被整体赋值为函数/类/原始值**。而现实中的 CJS 模块大量采用这种形式：

```typescript
// @Filename: exports-function.js
module.exports = function hello() {
  console.log("Hello, world!");
};
```

我们刚才说 `import *` 转译成简单的 `require`，那就可以这样导入：

```typescript
import * as hello from "./exports-function";
hello();

// transpiles to:

const hello = require("./exports-function");
hello();
```

输出运行时能跑，但**违反规范**：按 JS 规范，命名空间导入 `import *` 永远解析为一个**模块命名空间对象**（成员是各导出的对象），绝不可能是函数。可这里 `require` 返回的是函数 `hello`。对应关系失效了。

> [!important] 核心矛盾
> 转译器的目标是：让用户在运行时支持 ESM 后，能**无缝**把转译出的 CJS 换成原生 ESM 输入，行为没有任何可观察变化。要做到这点，就必须正确预测未来运行时的互操作行为——而 2015 年这一切都还没定。

---

## 二、__esModule 标志的诞生

其他转译器也在想办法，思路大致是：

1. 要导入一个「导出函数/原始值」的 CJS 模块，显然得用**默认导入**（命名空间导入非法，命名导入没意义）。
2. 这意味着实现互操作的运行时，很可能让 CJS 的**默认导入始终绑定整个 `exports`**。
3. 但要区分「真正的 CJS 模块」和「我们从 ESM 转译来的 CJS 模块」：对后者的默认导入应绑定到 `exports.default`，对前者绑定到整个 `exports`。
4. 于是转译时在输出里加个**特殊标记**：

```typescript
exports.A = {};
exports.B = {};
exports.default = "Hello, world!";
// Extra special flag!
exports.__esModule = true;
```

转译默认导入时检查这个标记：

```typescript
// import hello from "./module";
const _mod = require("./module");
const hello = _mod.__esModule ? _mod.default : _mod;
```

> [!tip] 传播史
> `__esModule` 最早出现在 Traceur，随后 Babel、SystemJS、Webpack 相继采用，成了事实标准。它本质是一套「我自己转译的模块」的身份证。

---

## 三、TS 的两个补救选项

### 3.1 allowSyntheticDefaultImports（只改类型检查）

TS 1.8 加入 `allowSyntheticDefaultImports`，让类型检查器把默认导入绑定到 `exports`（而非 `exports.default`）——针对那些没有 `export default` 声明的模块：

```typescript
// Error: import * as hello from "./exports-function";

// Old workaround:
import hello = require("./exports-function");

// New way, with `allowSyntheticDefaultImports`:
import hello from "./exports-function";
```

但官网指出它有三个遗留问题：

| 问题 | 说明 |
| :--- | :--- |
| 1. 与 `__esModule` 标志不一致 | Babel 等根据 `__esModule` 改变默认导入行为；此选项只在「找不到默认导出时」回退，有 `__esModule` 却无默认导出时行为对不上 |
| 2. 命名空间导入类型不变 | 造成 `import *` 和 `import default` 类型一样，但运行时应不同却报错的怪象 |
| 3. 不改 tsc 输出 | 最危险——用户以为解决了 `import *` 报错，实际只是静默了构建错误，输出代码在 Node 里会崩 |

### 3.2 esModuleInterop（检查 + 输出一致）

TS 2.7 引入 `esModuleInterop`，改进导入的类型检查，并**采用和多年前转译器相同的 `__esModule` 条件输出**。还加了 `import *` 的输出辅助函数，确保结果始终是对象、去掉调用签名，彻底解决「非模块实体」的合规问题。

> [!important] 关键结论
> 启用后，TS 的**类型检查、TS 的输出、整个转译/打包生态**在 CJS/ESM 互操作方案上达成一致——这套方案既符合规范，又可能被 Node 采纳。所以官网强烈推荐启用它。

> [!warning] 别单用 allowSyntheticDefaultImports
> 官网明确说：应避免在没有 `esModuleInterop` 时单独使用 `allowSyntheticDefaultImports`。它只改检查、不改输出，会生成不安全的 JS。要改就启用 `esModuleInterop`。

```mermaid
flowchart LR
    A["导入 CJS 模块"] --> B{"是否 __esModule?"}
    B -->|true| C["默认导入 = exports.default<br/>（自己转译的 ESM）"]
    B -->|false / 不存在| D["默认导入 = 整个 exports<br/>（真 CJS）"]
    C --> E["esModuleInterop<br/>检查与输出一致"]
    D --> E
```

---

## 四、Node.js 中的互操作：相似但不完美

Node.js v12 默认支持 ESM，也像打包器一样为 CJS 提供「合成默认导出」，让 ESM 能用默认导入访问整个 `exports`：

```typescript
// @Filename: export.cjs
module.exports = { hello: "world" };

// @Filename: import.mjs
import greeting from "./export.cjs";
greeting.hello; // "world"
```

这算一次顺利迁移的胜利。可惜相似之处大多到此为止。

### 4.1 坑一：没有 __esModule 检测（双重默认）

Node.js 无法用 `__esModule` 标志改变默认导入行为。于是转译过的模块（有 `default` 导出）被另一个转译模块导入时是一种表现，被 Node.js 原生 ESM 导入时是另一种表现：

```typescript
// @Filename: node_modules/dependency/index.js
exports.__esModule = true;
exports.default = function doSomething() { /*...*/ }

// @Filename: transpile-vs-run-directly.{js/mjs}
import doSomething from "dependency";
// Works after transpilation, but not a function in Node.js ESM:
doSomething();
// Doesn't exist after transpilation, but works in Node.js ESM:
doSomething.default();
```

TS 转译的默认导入在目标缺少 `__esModule` 时才合成默认导出，而 Node.js **总是**合成——这就是「双重默认」问题。

### 4.2 坑二：命名导出不可靠

Node.js 会用**静态分析**在代码执行前找出 CJS 的 `exports` 属性作为命名导出；而转译模块是运行时解析命名导入。结果：

```typescript
// @Filename: named-exports.cjs
exports.hello = "world";
exports["worl" + "d"] = "hello";

// @Filename: transpile-vs-run-directly.{js/mjs}
import { hello, world } from "./named-exports.cjs";
// `hello` works, but `world` is missing in Node.js 💥

import mod from "./named-exports.cjs";
mod.world;
// Accessing properties from the default always works ✅
```

> [!tip] 实用结论
> 从 CJS 导入时，**默认导入再取属性**（`mod.world`）比命名导入（`import { world }`）更可靠。TS 无法从声明文件判断静态分析是否会成功，所以乐观假设成功——这限制了它捕获运行时崩溃的能力。

### 4.3 坑三：require ESM 受限（Node v22 前）

在低于 v22.12.0 的 Node.js 里，`require` 解析到 ES 模块会崩溃。这意味着已发布的库无法从转译模块迁移到原生 ESM 而不破坏 CommonJS 使用者：

```typescript
// @Filename: node_modules/dependency/index.js
export function doSomething() { /* ... */ }

// @Filename: dependent.js
import { doSomething } from "dependency";
// ✅ Works if dependent and dependency are both transpiled
// ✅ Works if dependent and dependency are both true ESM
// ✅ Works if dependent is true ESM and dependency is transpiled
// 💥 Crashes if dependent is transpiled and dependency is true ESM
```

### 4.4 坑四：不同的模块解析算法

Node.js 为 ESM 引入了新的解析算法，与 require 的老算法大不相同：

```typescript
// @Filename: add.js
export function add(a, b) {
  return a + b;
}

// @Filename: math.js
export * from "./add";
//            ^^^^^^^
// Works when transpiled to CJS,
// but would have to be "./add.js"
// in Node.js ESM.
```

> [!important] 关键结论
> 四个坑加在一起说明：**从转译模块无缝迁移到原生 ESM 在 Node.js 中是不可能的**。我们能做的，是用正确的配置把风险降到最低。

---

## 五、结论与实践建议

### 5.1 设置正确的 module 选项

不同宿主互操作规则不同，TS 必须知道每个文件是哪种模块、该用哪套规则。这就是 `module` 选项的目的。

> [!warning] 关键
> 编译器的输出**不会**检查 Node.js 兼容性，除非把 `module` 设为 `node16`/`node18`/`nodenext`。跑在 Node.js 的代码受比打包器代码更严格的规则约束。

### 5.2 应用：始终启用 esModuleInterop

- **用 tsc 输出的应用**：启用与否影响不大（tsc 检查和生成是同步的），但关闭它会让你能写出语义上违反 ECMAScript 规范的代码，让未来迁移更难。
- **第三方转译器/打包器处理的应用**：启用更重要——主流工具都用类似 esModuleInterop 的策略，TS 要调整检查来匹配。

> [!tip] 关于辅助函数的反对意见
> 有人嫌 `__importDefault`/`__importStar` 增加体积。可用 `importHelpers` 从 tslib 导入。至于「辅助函数的 `__esModule` 检查不符合 Node 行为」——官网分析认为，那些变化恰恰与 Node 的真实策略一致，反而**让迁移更容易**。

### 5.3 库：特殊考虑

**以 CJS 发布的库应避免默认导出**——因为转译后的默认导出在不同工具/运行时访问方式各不相同：

```typescript
// Node.js ESM: 作为默认导入的 .default 属性
import pkg from "pkg";
pkg.default();

// 打包器/转译的 ESM: 作为默认导入本身
import pkg from "pkg";
pkg();

// 原生 CommonJS: 作为 require 的默认属性
const pkg = require("pkg");
pkg.default();
```

官网建议：需要发布 CJS 的库，**别用默认导出**——单一主导出用 `export =`，多导出用具名导出：

```typescript
- export default function doSomething() { /* ... */ }
+ export = function doSomething() { /* ... */ }
```

**声明文件要避免「传染性」配置**。库的 `.d.ts` 里若写了依赖 `esModuleInterop` 的默认导入，会强迫所有用户也启用它:

```typescript
// ⚠️ 传染性写法
import express from "express";
declare function doSomething(req: express.Request): any;
export = doSomething;

// ✅ 推荐
import express = require("express");
```

> [!important] 终极建议
> 想最大化兼容性的库作者：用 `verbatimModuleSyntax` 强制 CJS 文件用 CJS 风格语法，规避 esModuleInterop 相关歧义。随着越来越多库转向纯 ESM 发布，这个问题的重要性会下降。

```mermaid
flowchart TD
    A["选择策略"] --> B{"应用还是库?"}
    B -->|应用| C["启用 esModuleInterop"]
    C --> C1["用 tsc: 更规范"]
    C --> C2["用打包器: 与工具对齐"]
    B -->|库| D["避免默认导出"]
    D --> D1["单导出: export ="]
    D --> D2["多导出: 具名导出"]
    D --> E["声明文件用 import = require"]
    E --> F["或启用 verbatimModuleSyntax"]
```

---

## 📌 核心要点速查

| 概念 | 一句话 | 关键点 |
| :--- | :--- | :--- |
| `__esModule` | 转译模块的「身份证」 | 区分自己转译 vs 真 CJS |
| allowSyntheticDefaultImports | 只改类型检查 | 不改输出，危险，别单用 |
| esModuleInterop | 检查 + 输出都对齐生态 | TS 2.7，强烈推荐 |
| 双重默认 | Node 总合成默认导入 | 转译模块在 Node ESM 下行为变 |
| 命名导出 | Node 靠静态分析 | 不可靠，取默认再取属性更稳 |
| require ESM | v22.12 前崩溃 | 阻碍库迁移到纯 ESM |
| 库默认导出 | 跨工具访问方式不一 | 避免，用 export = |
| 传染性声明 | 强迫用户同配置 | 库声明用 import = require |

---

## ⚠️ 常见误区

> [!warning] 误区 1：allowSyntheticDefaultImports 和 esModuleInterop 差不多
> 差很多。前者只改类型检查、不改 tsc 输出，会生成在 Node 里崩的代码；后者同时对齐检查与输出，符合规范。要改就启用 esModuleInterop。

> [!warning] 误区 2：`import * as x` 能像 `require` 一样当函数调用
> 不行。按 ESM 规范，命名空间导入永远是对象。转译器里碰巧能跑是因为转成了 `require`，但那是违规的。esModuleInterop 会捕获这种非法调用。

> [!warning] 误区 3：从 CJS 命名导入 `import { world }` 总可靠
> 不一定。Node.js 用静态分析提前找 `exports` 属性，动态拼接的属性名（如 `exports["worl"+"d"]`）找不到。默认导入后取属性（`mod.world`）更可靠。

> [!warning] 误区 4：库用 `export default` 很现代，没问题
> 对 CJS 库是坑：不同工具/运行时访问方式不同（`.default()` vs `()`），用户会困惑。CJS 库应该用 `export =` 或具名导出。

> [!warning] 误区 5：只要配好 tsconfig，转译代码就能无缝迁移到原生 ESM
> 不能。四个坑（双重默认、命名导出、require 限制、解析算法）决定了无缝迁移在 Node.js 里不可能。esModuleInterop 只是「朝正确方向的一步」。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · 简述

`__esModule` 标志是做什么的？为什么需要它？

> [!quote]- 答案与解析
> **答案：** 它是转译器在 ESM→CJS 输出里加的一个特殊字段（`exports.__esModule = true`），用来标记「这个 CJS 模块是从 ESM 转译来的」。
>
> 需要它，是为了区分两类模块：转译来的模块，其默认导入应绑定到 `exports.default`；真正的 CJS 模块，其默认导入应绑定到整个 `exports`。转译器据此生成不同代码。
>
> 解析：它最早出现在 Traceur，后被 Babel、SystemJS、Webpack 采用，成了事实标准。

### 第 2 题 · 简述

`allowSyntheticDefaultImports` 和 `esModuleInterop` 的关键区别是什么？官网推荐哪个？

> [!quote]- 答案与解析
> **答案：** `allowSyntheticDefaultImports` **只改类型检查**，不改变 tsc 输出的 JS；`esModuleInterop` 既改类型检查，又采用 `__esModule` 条件的输出，还与生态对齐、修复了命名空间导入的合规问题。
>
> 官网推荐 `esModuleInterop`，并明确说要避免在没有它时单独用 `allowSyntheticDefaultImports`——因为后者会静默错误、生成在 Node 里崩溃的 JS。
>
> 解析：核心是「检查与输出是否同步」。

### 第 3 题 · 简述

什么是「双重默认」问题？

> [!quote]- 答案与解析
> **答案：** Node.js 在 ESM 导入 CJS 时**总是**合成一个默认导出（绑定整个 `exports`），且无法像转译器那样根据 `__esModule` 标志改变行为。
>
> 于是转译模块（有 `default` 导出）被另一个转译模块导入时，`doSomething()` 可调用；但被 Node.js 原生 ESM 导入时，`doSomething` 变成整个 exports 对象，必须 `doSomething.default()` 才能调用——同一个模块两种表现。
>
> 解析：这是「无缝迁移到原生 ESM 不可能」的核心原因之一。

### 第 4 题 · 简述

从 CJS 模块导入时，为什么 `import mod from "..."` 再 `mod.world` 比 `import { world } from "..."` 更可靠？

> [!quote]- 答案与解析
> **答案：** Node.js 在代码执行前用**静态分析**寻找 CJS 的 `exports` 属性来合成命名导出。动态拼接的属性名（如 `exports["worl" + "d"] = "hello"`）静态分析找不到，所以 `import { world }` 会失败。
>
> 而默认导入绑定的是整个 `exports` 对象，运行时取其属性 `mod.world` 总能拿到实际存在的值。
>
> 补充：TS 无法从声明文件判断静态分析是否成功，所以乐观假设成功，限制了它捕获这类运行时错误的能力。
>
> 解析：实用建议——CJS 互操作优先「默认导入 + 取属性」。

### 第 5 题 · 简述

你要发布一个以 CommonJS 形式分发的库，包含一个主函数。请说明为什么不该用 `export default`，给出正确写法，并解释声明文件的「传染性」问题如何避免。

> [!quote]- 答案与解析
> **答案：**
>
> **不该用 `export default` 的原因：** 转译后的默认导出在不同工具/运行时访问方式不同——Node.js ESM 里要 `pkg.default()`，打包器/转译 ESM 里是 `pkg()`，原生 CJS 里是 `require("pkg").default()`。用户会困惑，写跨环境代码会陷入困境。
>
> **正确写法：** 单一主导出用 `export =`：
> ```typescript
> - export default function doSomething() { /* ... */ }
> + export = function doSomething() { /* ... */ }
> ```
> 多导出模块用**具名导出**。
>
> **声明文件的传染性：** 若 `.d.ts` 里写 `import express from "express"`（依赖 esModuleInterop），没启用该选项的用户引用时会报错，等于库把自己的配置强迫给用户。避免办法：声明文件用 `import express = require("express")`，或用 `verbatimModuleSyntax` 强制 CJS 风格语法。
>
> 解析：库配置的核心是「不给用户添麻烦」——避免默认导出、避免传染性声明、追求最大兼容性。

---

> [!success] 完成本篇！
> 你已经把 ESM/CJS 互操作的历史纠葛梳理清楚了。至此模块体系（理论 → 指南 → 参考 → 附录）全部读完。想回顾整体框架回到 [[01-模块介绍|01 · 模块介绍]]，动手配置看 [[01-选择编译器选项|01 · 选择编译器选项]]。
