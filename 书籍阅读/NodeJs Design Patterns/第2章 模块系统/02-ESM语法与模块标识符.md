---
title: 02 ESM 语法与模块标识符
tags: [Node.js, 读书总结, 模块系统, ESM]
book: Node.js Design Patterns 4e
chapter: 2
section: 02
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 02 · ESM 语法与模块标识符

> [!quote] 一句话核心
> ESM 用 **`export` 声明"我给出什么"、`import` 声明"我要什么"**；导入名只是指向导出绑定的**只读活链接**，不是拷贝。写法只有几种，但每种都有语义差别。

⬅️ [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/01-模块的由来与依赖图|01 模块的由来与依赖图]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/00-第2章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/03-ESM解析与三阶段加载|03 ESM 解析与三阶段加载]] ➡️

---

## ⚙️ 导出与导入的四种组合

```mermaid
flowchart TB
    E["export"] --> N["命名导出<br/>export const a / export function f"]
    E --> D["默认导出<br/>export default expr"]
    E --> R["重导出<br/>export { x } from './m.js'"]
    E --> S["整体命名空间<br/>export * as ns from './m.js'"]
    I["import"] --> I1["import { a, f } from './m.js'"]
    I --> I2["import def from './m.js'"]
    I --> I3["import def, { a } from './m.js'"]
    I --> I4["import * as ns from './m.js'"]
    I --> I5["import('./m.js')  动态导入"]
```

```js
// math.js —— 命名导出：一个名字对应一个绑定
export const PI = 3.14159
export function add(a, b) { return a + b }
export class Vector2 { constructor(x, y) { this.x = x; this.y = y } }

// logger.js —— 默认导出：一个模块最多一个，名字由导入方决定
export default function log(msg) { console.log(msg) }

// app.js —— 混合导入；默认导出必须写在花括号外
import log, { PI, add as sum } from './both.js'   // 默认 + 命名混合导入
import * as math from './math.js'                // 命名空间对象，只读

log(`PI = ${PI}, 1 + 2 = ${sum(1, 2)}`)
console.log(Object.keys(math))                  // ['PI', 'add', 'Vector2']
```

> [!tip] 默认导出 vs 命名导出怎么选
> 书里的建议很直接：**优先命名导出**。原因有三：导入名必须与导出一致（重构可靠、自动补全准确）、便于 tree-shaking、一个模块有多个能力时不必硬塞进一个对象。默认导出适合"这个模块就是这一个东西"（如一个类、一个函数）。混用时，`import log, * as ns` 里默认导出**不会**出现在 `ns` 上。

## 🧩 模块标识符（Module identifiers）

`import` 后面的字符串不是随便写的路径，分三类：

| 类型 | 例子 | 解析规则 |
| :--- | :--- | :--- |
| 相对/绝对路径 | `'./utils.js'`、`'../db/index.js'`、`'file:///opt/app/x.js'` | 相对当前模块 URL 解析，**必须写扩展名** |
| 裸标识符（bare specifier） | `'fastify'`、`'lodash/fp'` | 查 `node_modules`，或走 `package.json` 的 `imports`/`exports` |
| URL | `'https://example.com/m.js'`、`'data:text/javascript,...'` | Node 默认不支持远程 `https:` 导入，需 `--experimental-network-imports` 类方案或自建 loader |

```jsonc
// package.json 里的两种"别名"机制（jsonc 仅用于示意注释，真实文件不能写注释）
{
  "imports": {                    // # 开头：仅包内部可用
    "#config": "./src/config.js",
    "#db/*": "./src/db/*.js"
  },
  "exports": {                    // 包的对外入口表，同时充当封装边界
    ".": { "import": "./esm/index.js", "require": "./cjs/index.cjs" },
    "./utils": "./esm/utils.js"
  }
}
```

```js
// 使用别名：源码里不出现 ../../，重构目录不动 import
import config from '#config'
import { pool } from '#db/pool'

// 动态导入：表达式、按条件、按需；返回 Promise<ModuleNamespace>
const { default: chalk } = await import('chalk')
if (process.env.NODE_ENV === 'test') {
  const { mock } = await import('./mock.js')
  mock()
}
```

**静态导入与动态导入的区别**：静态 `import` 只能出现在模块顶层、只能用字面量，参与解析阶段建图；`import()` 是运行时函数，可在任意位置、可拼路径、可用于 CJS，代价是**无法被静态分析**，打包器不能为它做 tree-shaking。

## 💻 代码落地：一个模块的完整样子

```js
// src/counter.js —— 导出的是"绑定"，不是快照
let count = 0
export function inc() { count++ }
export function get() { return count }
export { count as current }              // 导出当前绑定本身

// src/main.js
import { inc, current } from './counter.js'
console.log(current)                     // 0
inc()
console.log(current)                     // 1  ← 活链接：跟着源模块变化
// current = 10                          // ❌ TypeError: Assignment to constant variable（导入绑定只读）
```

```bash
# 运行前要告诉 Node "这是 ESM"：二选一
# 1) package.json 加 "type": "module"
# 2) 或用 .mjs 扩展名（.cjs 则强制 CJS）
node src/main.js
```

## ⚠️ 边界与坑

> [!warning] 写 ESM 最容易撞的四堵墙
> 1. **相对路径必须带扩展名**：`import './utils'` 在 Node 里直接 `ERR_MODULE_NOT_FOUND`；浏览器和打包器习惯的无扩展名写法在 Node 不成立（例外：包 `exports` 映射）。
> 2. **目录导入不自动找 `index.js`**：`import './db'` 不合法，要写 `'./db/index.js'`。
> 3. **`import` 会提升**：写在文件中间也按顶层处理，别指望"先执行上面代码再导入"。
> 4. **导出绑定只读，但对象内容可变**：`import obj from './x.js'` 后 `obj.a = 1` 可以，`obj = {}` 报错。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | 如何启用 ESM | `.mjs` 扩展名或 `package.json` 的 `"type": "module"` | 官网 ESM 文档一致；并建议库作者同时提供 `exports` 条件导出 | 一致 |
> | 裸标识符解析 | `node_modules` 查找 + `exports`/`imports` | 官网 Packages 文档：`exports` 封装包内部，`imports` 仅限包内 `#` 别名 | 一致 |
> | 远程 URL 导入 | 不在正文，属可选实验 | 官网无 `https:` 导入的稳定特性；`data:` 与 `file:` URL 可用 | 书为简化（Node 不支持远程导入） |
>
> 官方出处：[ECMAScript modules](https://nodejs.org/api/esm.html) ｜ [Packages: exports](https://nodejs.org/api/packages.html#package-entry-points)

> [!quote]- 🧠 自测 3 题
> **Q1：** `import x from './m.js'` 与 `import * as x from './m.js'` 拿到的 `x` 有什么不同？
> **A1：** 前者拿的是 `m.js` 的默认导出；后者拿的是命名空间对象（含全部命名导出，不含默认导出本身，默认导出在 `.default` 上），且属性只读不可新增删除。
>
> **Q2：** 为什么说 ESM 的导入是"活链接"？用一行代码说明。
> **A2：** 导入绑定指向源模块的同一个变量，源模块改它，导入方立即看到新值；但导入方不能给它赋值。
>
> **Q3：** `import()` 和静态 `import` 各适合什么场景？
> **A3：** 静态导入用于确定的固定依赖，参与建图、可 tree-shaking；`import()` 用于条件加载、按需加载、CJS 中加载 ESM、或路径在运行时才确定的场景。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第2章 模块系统/01-模块的由来与依赖图|01 模块的由来与依赖图]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第2章 模块系统/03-ESM解析与三阶段加载|03 ESM 解析与三阶段加载]]、[[书籍阅读/NodeJs Design Patterns/第2章 模块系统/05-ESM与CJS的差异及互操作|05 ESM 与 CJS 的差异及互操作]] ｜ **易混**：[[书籍阅读/NodeJs Design Patterns/第2章 模块系统/04-CommonJS机制|04 CommonJS 机制]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/01-模块的由来与依赖图|01 模块的由来与依赖图]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/00-第2章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/03-ESM解析与三阶段加载|03 ESM 解析与三阶段加载]] ➡️
