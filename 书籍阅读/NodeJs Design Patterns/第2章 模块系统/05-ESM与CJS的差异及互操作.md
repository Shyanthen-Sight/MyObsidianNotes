---
title: 05 ESM 与 CJS 的差异及互操作
tags: [Node.js, 读书总结, 模块系统, ESM]
book: Node.js Design Patterns 4e
chapter: 2
section: 05
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 05 · ESM 与 CJS 的差异及互操作

> [!quote] 一句话核心
> ESM 与 CJS 是两套**不同的语义**（严格模式、`this`、顶层 await、缺失的 `__dirname`）；互操作的原则是：**ESM 能自然 `import` CJS（默认导出 = `module.exports`），CJS 尽量用动态 `import()` 消费 ESM**。

⬅️ [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/04-CommonJS机制|04 CommonJS 机制]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/00-第2章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/06-模块的边界行为与monkey-patching|06 边界行为与 monkey-patching]] ➡️

---

## 📊 差异总表

| 维度 | CommonJS | ES Modules |
| :--- | :--- | :--- |
| 加载时机 | 运行时，`require()` 调用才加载 | 解析阶段静态建图，先连后跑 |
| 绑定性质 | 值/对象引用快照 | 只读活链接 |
| 严格模式 | 默认关闭 | 自动开启 |
| 顶层 `this` | `module.exports` | `undefined` |
| 顶层 `await` | 不支持 | 支持 |
| 循环依赖 | 返回半成品 `exports` | 先实例化，读未初始化绑定会 TDZ 报错 |
| 路径规则 | 可省扩展名、目录找 index | 必须写全，支持 URL、`exports` 映射 |
| 自由变量 | `__dirname`、`__filename`、`require` | 用 `import.meta.dirname/filename`、`createRequire` |
| 动态加载 | `require(expr)` | `await import(expr)` |
| 导入 JSON | `require('./x.json')` | `import j from './x.json' with { type: 'json' }` |
| 静态分析 | 弱（调用表达式） | 强（字面量顶层 import） |

## 🧩 缺失引用的替代写法

```js
// ESM 里没有 __dirname / __filename / require，三个替代品
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
import { createRequire } from 'node:module'

const __filename = fileURLToPath(import.meta.url)   // 老写法
const __dirname = dirname(__filename)
// 现代写法（Node 20.11+ / 21.2+）
console.log(import.meta.filename, import.meta.dirname)

const require = createRequire(import.meta.url)      // 需要同步 require 时（如加载 CJS 包或 .node）
const pkg = require('./package.json')
```

```js
// 严格模式与 this 的差异，一眼看出
console.log(this)            // CJS: {} (即 module.exports)   ESM: undefined
undeclared = 1               // CJS: 悄悄挂到全局            ESM: ReferenceError（严格模式）
```

## 🔁 互操作：两个方向的规则

### ① ESM 导入 CJS

```js
// CJS 侧 cjs-lib.js
module.exports = function greet(n) { return `hi ${n}` }
module.exports.version = '1.0.0'

// ESM 侧：默认导入就是 module.exports 整个对象
import greet from './cjs-lib.js'
console.log(greet('Ada'), greet.version)

// Node 的 cjs-module-lexer 尽力静态识别命名导出，常见写法能这样写：
import { version } from './cjs-lib.js'      // 对简单 exports.foo = ... 有效
// 但动态拼装的导出（如 Object.assign(module.exports, ...)）识别不到，必须走默认导入再解构
```

### ② CJS 导入 ESM

```js
// ✅ 推荐：动态 import()（返回 Promise，可在 CJS 里用 await 或 .then）
async function load() {
  const { default: pino } = await import('pino')     // 纯 ESM 包也能这样用
  return pino()
}

// ⚠️ Node 22.12+ 起 require() 也能加载 ESM，但要求模块图里没有顶层 await
// 有顶层 await 时会报 ERR_REQUIRE_ASYNC_MODULE
const esm = require('./no-tla.mjs')
```

```jsonc
// CJS 提供"双入口"给两种消费者：package.json 条件导出
{
  "name": "my-lib",
  "type": "module",
  "exports": {
    ".": {
      "import": "./dist/index.js",
      "require": "./dist/index.cjs",
      "types": "./dist/index.d.ts"
    }
  }
}
```

## 📦 导入 JSON 文件

```js
// ESM：必须带导入属性，且 Node 建议用 with { type: 'json' }
import pkg from './package.json' with { type: 'json' }
console.log(pkg.version)

// 需要修改内容 / 容错解析时，用 fs 读更可控
import { readFile } from 'node:fs/promises'
const data = JSON.parse(await readFile(new URL('./config.json', import.meta.url), 'utf8'))

// CJS 一直都可以
const pkg2 = require('./package.json')
```

> [!warning] JSON 导入的两个坑
> 1. **只给默认导出**：不能 `import { version } from './package.json'`，只能默认导入后取属性。
> 2. **旧语法 `assert { type: 'json' }` 已废弃**，Node 22 起统一为 `with { type: 'json' }`。

## 🧩 书中案例：一个包怎么同时活在两套生态里

书里以 `string-width` 这类热门小包为例：用 TypeScript 写源码，编译出 ESM 与 CJS 两份产物，靠 `exports` 的 `import` / `require` 条件分流，再用 `types` 指向声明文件。这样不论消费者是 ESM 项目还是老 CJS 项目，都能拿到对应格式，而不会出现 `ERR_REQUIRE_ESM`。代价是：**双份产物要各自测一遍**，且 `exports` 一旦写死，包内文件就不再能被 `require('pkg/internal/xx')` 直接访问（封装变强，但属于破坏性变更）。

## ⚠️ 边界与坑

> [!warning] 互操作常见错误
> - `import pkg from 'cjs-pkg'` 拿到的是 `module.exports` 本身，不是 `{ default: ... }`；而 `import * as ns from 'cjs-pkg'` 的 `ns.default` 才是它，命名导出由静态分析推断，可能不全。
> - 同一个 CJS 包在 ESM 里 `import`、在依赖里 `require`，可能拿到**两份实例**（一份 ESM 包装、一份 CJS 缓存），全局单例因此被打破。
> - `require()` 加载 ESM 目前仍是 Release candidate，不要在新库里把它当唯一入口。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | JSON 导入语法 | `with { type: 'json' }` | 官网 ESM 文档同步为 `with`，`assert` 已废弃 | 一致 |
> | CJS 侧命名导出识别 | 依赖 `cjs-module-lexer` 静态检测 | 官网 "Interoperability with CommonJS" 说明命名导出检测基于静态分析，动态定义不可见 | 一致 |
> | `import.meta.dirname` | 书中给出 | 官网 `import.meta.dirname` / `filename` 自 v20.11.0、v21.2.0 加入 | 一致 |
> | `require(esm)` | 书强调"不能 require ESM" | 官网：v20.19.0 / v22.12.0 起默认启用（无顶层 await 时），Stability 1.2 | 书略旧 |
>
> 官方出处：[Interoperability with CommonJS](https://nodejs.org/api/esm.html#interoperability-with-commonjs) ｜ [JSON modules](https://nodejs.org/api/esm.html#json-modules) ｜ [import.meta.dirname](https://nodejs.org/api/esm.html#importmetadirname)

> [!quote]- 🧠 自测 3 题
> **Q1：** ESM 里 `import x from './cjs.js'` 的 `x` 是什么？
> **A1：** 就是该 CJS 模块的 `module.exports`，没有额外包一层 `default`；命名导出只是 Node 额外尽力推断的便利。
>
> **Q2：** 为什么 CJS 里加载纯 ESM 包推荐 `await import()` 而不是 `require()`？
> **A2：** `require(esm)` 仅支持不含顶层 await 的同步可求值 ESM，且仍是候选特性；`import()` 返回 Promise，兼容所有 ESM，也符合"异步世界用异步接口"。
>
> **Q3：** ESM 里要读 `package.json` 的版本号，两种做法各自的适用场景？
> **A3：** `import pkg from './package.json' with { type: 'json' }` 简单直接、静态可见；需要容错、需要读非固定路径或要改内容时用 `fs.readFile` + `JSON.parse`。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第2章 模块系统/04-CommonJS机制|04 CommonJS 机制]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第2章 模块系统/03-ESM解析与三阶段加载|03 ESM 解析与三阶段加载]]、[[书籍阅读/NodeJs Design Patterns/第2章 模块系统/07-TypeScript编译与模块配置|07 TypeScript 编译与模块配置]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/04-CommonJS机制|04 CommonJS 机制]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/00-第2章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/06-模块的边界行为与monkey-patching|06 边界行为与 monkey-patching]] ➡️
