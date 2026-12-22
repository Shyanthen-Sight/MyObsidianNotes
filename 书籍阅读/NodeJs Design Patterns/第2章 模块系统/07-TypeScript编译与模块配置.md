---
title: 07 TypeScript 编译与模块配置
tags: [Node.js, 读书总结, 模块系统, TypeScript]
book: Node.js Design Patterns 4e
chapter: 2
section: 07
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 07 · TypeScript 编译与模块配置

> [!quote] 一句话核心
> `tsc` 在模块系统里干两件事：**把 TS 语法擦成 JS（并可改写成另一种模块格式）**、**按规则找到每个 `import` 的类型**。前者由 `module` 决定，后者由 `moduleResolution` 决定；两者必须和"你打算怎么运行"对齐。

⬅️ [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/06-模块的边界行为与monkey-patching|06 边界行为与 monkey-patching]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/00-第2章导读|本章导读]] ｜ 下一章 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/00-第3章导读|第3章 回调与事件]] ➡️

---

## ⚙️ 三组配置决定一切

```mermaid
flowchart TB
    TS["源码 .ts<br/>import x from './y.js'"] --> MOD["module<br/>输出什么格式"]
    TS --> RES["moduleResolution<br/>怎么找模块与类型"]
    TS --> EMIT["tsc 产物 .js"]
    EMIT --> RUN["node 运行"]
    MOD --> C1["nodenext<br/>按 package.json 决定"]
    MOD --> C2["commonjs<br/>require/exports"]
    MOD --> C3["esnext<br/>保持 import/export"]
    RES --> R1["nodenext<br/>强制写扩展名 + exports"]
    RES --> R2["bundler<br/>交给打包器"]
```

```jsonc
// tsconfig.json —— Node 现代项目的推荐基线
{
  "compilerOptions": {
    "target": "es2024",
    "module": "nodenext",            // 输出格式随 package.json 的 type 走
    "moduleResolution": "nodenext",  // 必须与 module 配套
    "verbatimModuleSyntax": true,    // 类型导入必须写 import type，不被静默消除
    "strict": true,
    "outDir": "dist",
    "rootDir": "src",
    "sourceMap": true
  },
  "include": ["src/**/*.ts"]
}
```

| 配置项 | 作用 | 常见错误 |
| :--- | :--- | :--- |
| `module` | 产物是 ESM 还是 CJS，以及如何处理 `.ts` 里的 `import` | 设成 `commonjs` 却把 `"type": "module"` 写进 package.json → 产物变成 ESM 语法 |
| `moduleResolution` | 解析 `import` 与 `.d.ts` 的算法 | 用 `node`（已废弃的 node10）读不到 `exports` 映射 |
| `verbatimModuleSyntax` | 不擅自改写 / 删除 import，类型导入必须 `import type` | 没开它时，纯类型导入被删掉，但带上副作用导入就容易踩坑 |
| `esModuleInterop` | 允许 `import fs from 'node:fs'` 这类默认导入 CJS | 开了以后 **类型层** 允许，运行时能否默认导入取决于 Node 的 CJS 互操作 |

## 💻 输入语法 → 输出产物

```ts
// src/greet.ts —— 用 ESM 语法书写
import type { User } from './types.js'        // 只导入类型，编译后被擦除
import { readFile } from 'node:fs/promises'

export async function loadUser(id: string): Promise<User> {
  const raw = await readFile(`data/${id}.json`, 'utf8')
  return JSON.parse(raw) as User
}

export default loadUser
```

```js
// 产物（module: "nodenext"，且 package.json 为 "type": "module"）
import { readFile } from 'node:fs/promises';       // 类型导入整行消失
export async function loadUser(id) { /* ... */ }
export default loadUser;
```

```js
// 产物（module: "commonjs"）—— 同一个源文件被改写成 require/exports
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadUser = loadUser;
exports.default = void 0;
const promises_1 = require("node:fs/promises");
async function loadUser(id) { /* ... */ }
exports.default = loadUser;
```

> [!warning] 路径改写是"不做的"
> `tsc` 不会把你写的 `'./types.js'` 改成 `'./types.ts'`，也不会改成 `'./types'`。所以 TS-ESM 项目里**源码中就要写 `.js` 扩展名**（哪怕磁盘上是 `.ts`）——这是"编译后路径必须真实存在"倒推出来的约定。现代打包器/`tsx`/Node 类型剥离允许省略，但 `--module nodenext` 的严格模式会报错。

## 🧩 模块解析：`nodenext` 到底查什么

```jsonc
// 以 import 'fastify' / import './utils.js' 为例
// 1) 相对路径：只认带扩展名的真实文件；不做目录 index 猜测
// 2) 裸标识符：node_modules/fastify/package.json → "exports" 条件匹配
//    条件按运行时：import → "import"，require → "require"，类型 → "types"
// 3) 子路径：import 'fastify/type-provider-typebox' 必须在 exports 里声明
```

```ts
// package.json 没写 exports 的老包：退回 main / types 字段（legacy 行为）
// 自己写包时：给两份条件 + 一份 types，顺序敏感
{
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js",
      "require": "./dist/index.cjs"
    }
  }
}
```

## 🧩 书中提示：还要不要 `tsc` 编译

Node 自带类型剥离（第 1 章 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/10-Node.js与TypeScript|10 Node.js 与 TypeScript]]）能直接跑 `node app.ts`，但它**只擦类型不转换语法**：`enum`、`namespace`、参数属性等"需要生成代码"的 TS 特性会报错，`tsconfig` 的 `paths` 也不被读取。书里的判断是：

| 场景 | 建议 |
| :--- | :--- |
| 脚本、小服务、内部工具 | `node --experimental-strip-types` / 直接 `node app.ts`，CI 另跑 `tsc --noEmit` |
| 库、需要发布 | `tsc` 产出 JS + `.d.ts`，用 `exports` 提供双格式 |
| 大型应用、需要打包/热更新 | `tsx` / `tsup` / `esbuild` 转译，`tsc --noEmit` 单独做类型检查 |

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | `module: nodenext` 与扩展名 | 要求源码 import 写 `.js` | TypeScript 官方文档：`nodenext` 遵循 Node 的 ESM 解析，相对导入需完整扩展名 | 一致 |
> | Node 直接运行 TS | 支持类型剥离 | 官网 TypeScript 文档：默认启用类型剥离，仅支持可擦除语法，`tsconfig` 不生效，可用 `--experimental-transform-types` 转换 enum 等（注：该 flag 在 v26 已移除，相关能力并入默认流程） | 书略旧 |
> | `--experimental-strip-types` | 需显式开启 | 官网：v23.6 起默认启用，不再需要该 flag | 书略旧（书按 Node 24 语境） |
> | 拒绝加载 `node_modules` 中的 TS | 未涉及 | 官网明确：`node_modules` 下的 `.ts` 不会被类型剥离，只有 `node:` 与项目内文件支持 | 官网补充 |
>
> 官方出处：[TypeScript: Running TypeScript with Node.js](https://nodejs.org/api/typescript.html) ｜ [TS: moduleResolution](https://www.typescriptlang.org/tsconfig/#moduleResolution)

> [!quote]- 🧠 自测 3 题
> **Q1：** 为什么 `module` 与 `moduleResolution` 要一起设成 `nodenext`？
> **A1：** `module` 决定产物格式与如何理解 ESM/CJS，`moduleResolution` 决定找文件与类型的规则；只有同为 nodenext 才与 Node 的实际解析、`exports` 条件、扩展名要求完全一致。
>
> **Q2：** `import type` 和普通 `import` 在编译后有什么差别？为什么推荐 `verbatimModuleSyntax`？
> **A2：** `import type` 一定被擦除，普通 import 会保留；开启后 TS 不会偷偷改写或删掉 import，输出与源码一一对应，避免"看起来导入了、产物里没了"。
>
> **Q3：** 什么情况下可以不用 `tsc` 编译而直接跑 TS？
> **A3：** 只使用可擦除语法、不需要 `tsconfig` 路径别名、不发布产物的场景；类型检查仍需 `tsc --noEmit` 在 CI 中把关。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第2章 模块系统/05-ESM与CJS的差异及互操作|05 ESM 与 CJS 的差异及互操作]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/10-Node.js与TypeScript|10 Node.js 与 TypeScript]]、[[书籍阅读/NodeJs Design Patterns/第2章 模块系统/02-ESM语法与模块标识符|02 ESM 语法与模块标识符]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/06-模块的边界行为与monkey-patching|06 边界行为与 monkey-patching]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/00-第2章导读|本章导读]] ｜ 下一章 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/00-第3章导读|第3章 回调与事件]] ➡️
