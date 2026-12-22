---
title: 04 CommonJS 机制
tags: [Node.js, 读书总结, 模块系统, CommonJS]
book: Node.js Design Patterns 4e
chapter: 2
section: 04
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 04 · CommonJS 机制

> [!quote] 一句话核心
> CJS 的 `require` 是**同步函数调用**：解析路径 → 命中缓存就返回 → 否则把文件包进一个函数壳里执行 → 返回执行时拍下的 `module.exports`。它是"边执行边长出依赖图"的运行时模型。

⬅️ [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/03-ESM解析与三阶段加载|03 ESM 解析与三阶段加载]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/00-第2章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/05-ESM与CJS的差异及互操作|05 ESM 与 CJS 的差异及互操作]] ➡️

---

## ⚙️ require 的五个步骤

```mermaid
flowchart TB
    R["require('./logger')"] --> RES["① 解析 Resolve<br/>相对路径 → 绝对文件名"]
    RES --> CACHE{"② 缓存中有?"}
    CACHE -->|"有"| RET["直接返回 module.exports"]
    CACHE -->|"无"| WRAP["③ 包装 Wrap<br/>套上函数壳"]
    WRAP --> EXEC["④ 执行 Evaluate<br/>在隔离作用域里跑代码"]
    EXEC --> SET["module.exports 被赋值"]
    SET --> RET2["⑤ 返回并写入缓存"]
```

```js
// Node 实际执行的"包装函数"（--expose-internals 可见其源头）
(function (exports, require, module, __filename, __dirname) {
  // 你写的 logger.js 内容原封不动落在这里
  const prefix = 'INFO'
  function log(msg) { console.log(`[${prefix}] ${msg}`) }
  module.exports = { log }
})
```

| 注入的自由变量 | 含义 | ESM 中对应 |
| :--- | :--- | :--- |
| `exports` | 初始指向 `module.exports` 的空对象 | 无（用 `export`） |
| `require` | 模块私有的 `require` 函数 | 无（用 `import`，或 `createRequire`） |
| `module` | 当前模块对象（`exports`、`id`、`parent`、`paths`…） | 无 |
| `__filename` | 当前文件的绝对路径 | `import.meta.filename` |
| `__dirname` | 当前文件所在目录 | `import.meta.dirname` |

```js
// 缓存长什么样：require.cache 的键是解析后的绝对路径
require('./logger.js')
require('./logger')            // 命中同一键，不会二次执行
console.log(Object.keys(require.cache).length)   // 1（只剩这个）
delete require.cache[require.resolve('./logger.js')]   // 手动删缓存 → 下次重新执行
```

## 💻 代码落地：exports 与 module.exports 的经典坑

```js
// ❌ 错误：给 exports 整体重新赋值，断开了与 module.exports 的引用
exports = { log }              // module.exports 仍是 {}

// ✅ 正确：逐个挂属性
exports.log = log

// ✅ 正确：直接改 module.exports
module.exports = { log }
module.exports.verbose = function (m) { log(`VERBOSE: ${m}`) }   // 注意：之后导出的是对象
```

```js
// 单入口类库写法：导出一个类或函数
module.exports = class Logger {
  constructor(prefix) { this.prefix = prefix }
  log(m) { console.log(`[${this.prefix}] ${m}`) }
}

// 循环依赖：CJS 返回"执行到一半的 exports 快照"
// a.js
exports.loaded = false
const b = require('./b.js')     // 此时 b 拿到的 a 还是 { loaded: false }
exports.loaded = true

// b.js
const a = require('./a.js')     // 拿到半成品，能读到 loaded:false
exports.fromA = a.loaded
```

> [!warning] 循环依赖是"半成品快照"
> CJS 的环之所以经常"看起来能跑"，是因为导出的对象被**提前放进缓存**，对方 `require` 拿到的是引用；但此时属性可能还没挂上，所以 `a.someFunc()` 可能在顶层就 `TypeError`。与 ESM 的活链接 + TDZ 报错是两种不同的失败方式，可对照 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/03-ESM解析与三阶段加载|03 ESM 解析与三阶段加载]]。

## 🧩 书中案例：为什么 CJS 的路径可以省略扩展名和 index.js

`require('./utils')` 能跑，是因为解析算法按顺序试：精确文件 → `.js` → `.json` → `.node` → 当目录处理（读其 `package.json` 的 `main`，再试 `index.js` 等）。ESM 则把这份"猜测"取消了，改为要求显式写全——换来的是解析快、可预测、可静态分析。两条规则在同一个仓库里共存时最容易踩混：`package.json` 的 `type` 只决定 `.js` 被当成哪一种，`.cjs` / `.mjs` 永远强制自己的格式。

## ⚠️ 边界与坑

> [!warning] CJS 的四个限制
> 1. **同步加载**：`require` 阻塞，所以不能用来加载 ESM（`require(esm)` 在 Node 22+ 对**无顶层 await**的 ESM 已支持，但仍是实验性演进项，见下一篇）。
> 2. **顶层不能 `await`**：没有挂起语义，只能回调 / Promise。
> 3. **`this` 是 `module.exports`**（ESM 顶层是 `undefined`）。
> 4. **未被严格模式包裹**：CJS 默认非严格模式；ESM 自动严格模式。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | 模块包装函数 | 五个参数 `exports, require, module, __filename, __dirname` | 官网 Modules 文档列出同一组参数 | 一致 |
> | 缓存与 `require.cache` | 按解析后文件名缓存，可手动删除 | 官网 `require.cache` 文档一致 | 一致 |
> | `require(esm)` | 书按"不能加载 ESM"讲 | 官网：Node v22.12 / v20.19 起 `require()` 可加载**不含顶层 await** 的 ESM，仍标记 Stability 1.2 Release candidate | 书略旧 |
> | `__dirname` 替代 | 未涉及 | 官网 ESM 文档提供 `import.meta.dirname` / `import.meta.filename`（v20.11+ / v21.2+） | 官网补充 |
>
> 官方出处：[CommonJS modules](https://nodejs.org/api/modules.html) ｜ [require(esm)](https://nodejs.org/api/modules.html#loading-ecmascript-modules-using-require)

> [!quote]- 🧠 自测 3 题
> **Q1：** 为什么 `exports = {...}` 不能导出东西，而 `module.exports = {...}` 可以？
> **A1：** `exports` 只是函数参数，初始指向 `module.exports` 那个对象；重新赋值只改了局部变量指向，`require` 最后读的仍是 `module.exports`。
>
> **Q2：** CJS 的 `require` 返回的是值拷贝还是引用？
> **A2：** 是导出对象的引用（对象本身），但如果你解构了属性，解构出来的是当时的值；之后对方给 `module.exports` 换新对象时，你手里的引用也会过期。
>
> **Q3：** 删除 `require.cache` 里的条目会发生什么？
> **A3：** 下次 `require` 会重新执行该模块并得到新实例；旧实例仍被原来持有它的模块引用，于是同一模块出现两份状态——热重载与"单例被打破"的根源。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第2章 模块系统/01-模块的由来与依赖图|01 模块的由来与依赖图]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第2章 模块系统/03-ESM解析与三阶段加载|03 ESM 解析与三阶段加载]] ｜ **易混**：[[书籍阅读/NodeJs Design Patterns/第2章 模块系统/05-ESM与CJS的差异及互操作|05 ESM 与 CJS 的差异及互操作]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/03-ESM解析与三阶段加载|03 ESM 解析与三阶段加载]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/00-第2章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/05-ESM与CJS的差异及互操作|05 ESM 与 CJS 的差异及互操作]] ➡️
