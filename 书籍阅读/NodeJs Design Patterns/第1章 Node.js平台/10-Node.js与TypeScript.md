---
title: 10 Node.js 与 TypeScript
tags: [Node.js, 读书总结, TypeScript]
book: Node.js Design Patterns 4e
chapter: 1
section: 10
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 10 · Node.js 与 TypeScript

> [!quote] 一句话核心
> TypeScript 是给 JavaScript 加静态类型的"增强版"，**Node 只认识 JavaScript**；过去必须编译或借助 `ts-node` / `tsx`，如今 Node 内置了**类型剥离**，但只支持"可擦除语法"、不读 `tsconfig.json`——要完整能力还得靠第三方工具。

⬅️ [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/09-原生代码与Node-API|09 原生代码与 Node-API]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/00-第1章导读|本章导读]] ｜ 🏁 本章结束

---

## 🎯 TypeScript 是什么，为什么需要"编译"

TypeScript（微软开源）在 JavaScript 之上加了**静态类型系统**：可以声明函数参数类型、返回值类型、对象结构；这些类型在**代码运行前**就被检查，能提前抓到"访问不存在的属性""参数传错"等问题。

关键事实：**TS 代码不能直接在 Node 等 JS 平台上跑**。它先经过静态分析，再被"编译"（更准确说是转译）成普通 JavaScript 才能执行：

```mermaid
flowchart LR
    TS["example.ts<br/>TypeScript 源码（带类型）"]
    TSC["类型检查 + 转译<br/>tsc / tsx / Node 类型剥离"]
    JS["example.js<br/>纯 JavaScript"]
    RUN["node example.js<br/>运行"]
    TS --> TSC --> JS --> RUN
    TSC -.->|"类型错误：提前报错，不生成产物"| ERR["❌ 编译失败"]
```

## 💻 方式一：用官方编译器 `tsc` 预编译

最经典、最可控的做法：用 TypeScript 官方编译器把 `.ts` 编成 `.js`，再用 Node 运行 `.js`。

```ts
// example.ts —— 参数和返回值都有类型
function greet(name: string, age?: number): string {
  return age === undefined ? `Hello, ${name}!` : `Hello, ${name} (${age})!`
}

const message: string = greet('Node.js', 16)
console.log(message)
```

```bash
# 1) 项目里安装 TypeScript（开发依赖）
$ npm install --save-dev typescript

# 2) 编译：先类型检查，没问题才输出 example.js
$ npx tsc example.ts

# 3) 用 Node 运行编译产物
$ node example.js
Hello, Node.js (16)!
```

> [!note] `tsc` 会先检查再输出
> 如果 `example.ts` 有类型错误，`tsc` 会报错并不会按预期生成可用产物——这正是"把错误拦在运行前"的价值。大型项目通常配 `tsconfig.json` 全量编译。

## 💻 方式二：用 `tsx` / `ts-node` 免手动编译

每次改代码都手动 `tsc` 太麻烦。开发期常用运行器"边转译边运行"：

```bash
# 安装其一（任选）
$ npm install --save-dev ts-node
$ npm install --save-dev tsx

# 直接执行 .ts 文件
$ npx ts-node example.ts
$ npx tsx example.ts

# tsx 还能作为 Node 的加载器（loader）用，方便直接给 node 传额外 CLI 参数
$ node --import=tsx example.ts
```

> [!abstract] Loader 是什么
> Node 默认按自己的规则加载 CJS / ESM 模块；**自定义加载器允许你在模块加载过程中拦截并改写行为**。`tsx` 作为 TypeScript 加载器，会在加载 `.ts` 时先转译成 JS 再交给 Node 执行——于是不需要单独的构建步骤。

> [!warning] "即时转译"的代价
> `ts-node` / `tsx` 是**运行的时候才转译**：每次启动都付出转译时间。开发期很方便，**生产环境更推荐预编译**（`tsc` 产出 `dist/` 再 `node dist/index.js`），启动更快、部署产物更干净。另外要留意类型检查策略：`tsx` 只转译不做类型检查，`ts-node` 默认会做类型检查但启动更慢（可用 `--transpile-only` 关闭）；无论用哪个，CI 里都建议再跑一次 `tsc --noEmit`。

## ⚙️ 推荐 `tsconfig.json`（面向现代 Node）

用 `tsc` 或编辑器做类型检查时，`tsconfig.json` 决定编译目标与模块解析策略。官网 `typescript` 页针对"类型剥离 + 现代 Node"给了一份推荐配置，值得直接抄：

```json
{
  "compilerOptions": {
    "noEmit": true,
    "target": "esnext",
    "module": "nodenext",
    "rewriteRelativeImportExtensions": true,
    "erasableSyntaxOnly": true,
    "verbatimModuleSyntax": true
  }
}
```

| 选项 | 作用 |
| :--- | :--- |
| `noEmit` | 只做类型检查、不产出文件（产物交给 Node 直接跑 `.ts` 或别的构建器时用） |
| `target: "esnext"` | 面向现代 JS，不把新语法降级到老标准 |
| `module: "nodenext"` | 按 Node 的规则处理 ESM / CJS（配合 `package.json` 的 `type`） |
| `rewriteRelativeImportExtensions` | 允许源码里写 `import './a.ts'`，输出时自动改写成 `.js` |
| `erasableSyntaxOnly` | **禁止所有不可擦除的 TS 语法**（enum、参数属性等），与 Node 内置支持对齐 |
| `verbatimModuleSyntax` | 类型导入必须写 `import type`，与类型剥离的要求对齐 |

## 💻 方式三：Node 内置类型剥离（Type Stripping）

Node 核心团队一直在把 TypeScript 变成"一等公民"。现在的进展是：**Node 可以直接执行只含"可擦除语法"的 `.ts` 文件**——把类型标注替换成空白，不做类型检查，也无需 source map。

```bash
# Node 22.18+ / 23.6+ 默认开启；24.12+ / 25.2+ 已标记为稳定（Stable）
$ node example.ts
Hello, Node.js (16)!

# 需要临时关闭时（例如想确认某个文件没走类型剥离）
$ node --no-strip-types example.js
```

| 时间点 | 变化（官网 History） |
| :--- | :--- |
| v22.6.0 | 引入类型剥离（实验性，需 `--experimental-strip-types`） |
| v23.6.0 / v22.18.0 | **默认开启**类型剥离 |
| v24.3.0 / v22.18.0 | 不再输出实验性警告 |
| v25.2.0 / v24.12.0 | 类型剥离标记为 **Stable** |
| v26.0.0 | 移除 `--experimental-transform-types` 标志 |

### 哪些 TS 语法"擦不掉"？

内置支持只做**删除类型**，不做**代码生成**。凡是需要"把 TS 语法改写成新 JS 代码"的特性都会报错 `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`：

```ts
// ❌ 不可擦除：enum 会被编译成运行时的双向映射对象，Node 不会替你生成
enum Direction { Up, Down }

// ❌ 不可擦除：带运行时代码的 namespace
namespace A { export let x = 1 }

// ❌ 不可擦除：构造函数参数属性
class Point {
  constructor(public x: number, public y: number) {}
}

// ✅ 可擦除：这些写法只删类型，Node 直接能跑
type Point2 = { x: number; y: number }
const directions = { Up: 0, Down: 1 } as const
class Point3 {
  x: number
  y: number
  constructor(x: number, y: number) { this.x = x; this.y = y }
}
```

### 两个更容易踩的限制

```ts
// ① 类型导入必须写 type —— 否则 Node 认为你在导入一个“值”，运行时找不到就报错
// ✅
import type { Stats } from 'node:fs'
import { readFile, type PathLike } from 'node:fs'

// ❌ 运行时会尝试加载名为 Stats 的导出（并不存在）
// import { Stats } from 'node:fs'
```

```text
② 模块类型判定与 .js 完全一致（不会替你从 CJS 转 ESM）：
   .ts  → 看最近的 package.json 的 "type"（"module" 才是 ESM）
   .mts → 永远是 ESM（类似 .mjs）
   .cts → 永远是 CommonJS（类似 .cjs）
   .tsx → 不支持
   导入路径必须带扩展名：import './file.ts'，不能写 import './file'
```

> [!warning] 内置类型剥离 ≠ 完整 TypeScript
> - **不读 `tsconfig.json`**：`paths` 别名、把新语法降级到旧标准等依赖 tsconfig 的能力**故意不支持**；
> - **不做类型检查**：类型错误不会报错，仍需 `tsc --noEmit` 或编辑器检查；
> - **不处理 `node_modules` 里的 TS**：官方拒绝剥离 `node_modules` 下的 `.ts`（私有 workspace 包可用 `--experimental-strip-private-modules` 放宽）；
> - **没有装饰器转换**：装饰器目前是 TC39 Stage 3 提案，Node 只会在 JS 原生支持后才支持；
> - **依赖 WebAssembly 解析器**：WebAssembly 不可用时会抛 `ERR_WEBASSEMBLY_NOT_SUPPORTED`。

## 📦 `@types/node`：让 TS 认识 Node

Node 本身是 JS 写的，不含类型信息。没有 `@types/node`，TS 就不知道 `process`、`Buffer`、`node:fs` 的类型，既没有补全也查不出误用：

```bash
$ npm install --save-dev @types/node
```

```json
// tsconfig.json 片段：一般会自动从 node_modules/@types 加载，也可显式声明
{
  "compilerOptions": {
    "types": ["node"]
  }
}
```

## 🧭 怎么选：四种方式对比

| 方式 | 类型检查 | 支持全部 TS 语法 | 读 tsconfig | 启动开销 | 适用场景 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `tsc` 预编译 → `node dist.js` | ✅ | ✅ | ✅ | 运行时零开销 | **生产构建**、发布库 |
| `tsx` / `ts-node` 运行器 | 视配置 | ✅ | ✅（`tsx` 部分） | 每次启动转译 | 开发调试、脚本 |
| `node --import=tsx` | 否（需另跑 `tsc`） | ✅ | 视加载器 | 同上 | 需要给 `node` 传 CLI 参数时 |
| Node 内置类型剥离 | ❌ | 仅可擦除语法 | ❌ | 几乎为零 | 小脚本、教学示例、快速 demo |

> [!warning] 边界、坑与反模式
> 1. **以为 `node app.ts` 能跑就代表类型没问题**：内置剥离不做类型检查，`tsc --noEmit` 仍要单独跑（CI 里建议加上）。
> 2. **在 `node_modules` 里发布 TS 源码**：官方明确拒绝剥离依赖目录中的 TS；库应发布编译后的 JS + `.d.ts`。
> 3. **开了 `erasableSyntaxOnly` 还写 `enum`**：TS 会直接报错提醒；改用 `as const` 对象或联合类型替代。
> 4. **用 `paths` 别名 + 内置剥离**：`tsconfig.json` 被忽略，别名不生效；改用 `package.json` 的 `imports`（`#` 开头）或相对路径。
> 5. **忘了加 `.ts` 扩展名**：Node 的 ESM 解析要求导入路径带扩展名；配置 `rewriteRelativeImportExtensions` 才能在编译后自动改写。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | Node 直接运行 TS | "Node.js 24 起可用内置类型剥离直接执行 `.ts`" | 官网 History：v22.6.0 引入，v23.6.0 / v22.18.0 默认开启，**v25.2.0 / v24.12.0 标记 Stable** | 一致但**书略滞后**（未提已稳定） |
> | 仅支持可擦除语法 | enum、带运行时的 namespace、参数属性等不支持 | 官网列出同样四类不支持特性（enum、运行时 namespace、参数属性、import 别名），报 `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` | 一致 |
> | 忽略 `tsconfig.json` | 明确说 Node 忽略 tsconfig，runner 仍是最佳选择 | 官网：忽略 tsconfig，`paths` 等不支持；完整支持需第三方（如 `tsx`） | 一致 |
> | 标志变化 | 未提 `--experimental-transform-types` | 官网 History：**v26.0.0 移除 `--experimental-transform-types`**；现提供 `--no-strip-types` 关闭 | 官网新增信息 |
> | 类型导入 | 未展开 | 官网：必须用 `import type`，否则按值导入导致运行时错误；推荐 `verbatimModuleSyntax` | 书为简化 |
> | `node_modules` 限制 | 未提 | 官网：拒绝处理 `node_modules` 下的 TS 文件（私有包有实验开关） | 官网补充 |
> | `@types/node` | 建议安装以获取 Node 类型定义 | 属 DefinitelyTyped 社区包，nodejs.org 不托管；官网 TypeScript 页以 `tsx` 为完整支持示例 | 非 Node 核心包（建议一致） |
>
> 官方出处：[Modules: TypeScript](https://nodejs.org/api/typescript.html) ｜ [TypeScript 官网](https://www.typescriptlang.org/) ｜ [tsx](https://tsx.is/) ｜ [tsconfig: erasableSyntaxOnly](https://www.typescriptlang.org/tsconfig/#erasableSyntaxOnly)

> [!quote]- 🧠 自测 3 题（点击展开答案）
> **Q1：** `node example.ts` 能直接跑通，是否说明代码类型一定正确？
> **A1：** 不一定。内置类型剥离只是把类型语法替换成空白，不做任何类型检查；类型错误需要靠 `tsc --noEmit`（或编辑器 / `tsx` 之外的检查工具）来发现。
>
> **Q2：** 为什么 `enum` 和"带运行时代码的 namespace"不能被类型剥离支持？
> **A2：** 类型剥离只"删除"类型，不生成新代码；而 `enum` 和带运行时的 `namespace` 需要被编译成运行时的对象 / 函数，属于"改写并生成 JS"，因此报 `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`。
>
> **Q3：** 一个团队要把 TS 服务端项目部署到生产，你会怎么选工具链？
> **A3：** 生产用 `tsc` 预编译产出 `dist/`，`node dist/index.js` 启动，运行时零转译开销；开发期用 `tsx watch` 提升迭代速度；CI 里跑 `tsc --noEmit` 做类型检查。若只是内部小脚本，可直接用 Node 内置类型剥离（Node 22.18+ / 24.12+）。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/07-Node.js与现代JavaScript|07 现代 JavaScript]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/02-阻塞IO与非阻塞IO|02 阻塞 I/O 与非阻塞 I/O]]、[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/08-Node.js访问操作系统|08 访问操作系统服务]]、[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/09-原生代码与Node-API|09 原生代码与 Node-API]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/09-原生代码与Node-API|09 原生代码与 Node-API]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/00-第1章导读|本章导读]] ｜ 🏁 本章结束 ｜ 下一章：模块系统（待写）

