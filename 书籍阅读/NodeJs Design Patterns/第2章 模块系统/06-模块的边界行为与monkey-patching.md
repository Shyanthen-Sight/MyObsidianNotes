---
title: 06 修改其他模块：Monkey Patching
tags: [Node.js, 读书总结, 模块系统, MonkeyPatching]
book: Node.js Design Patterns 4e
chapter: 2
section: 06
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 06 · 修改其他模块：Monkey Patching

> [!quote] 一句话核心
> 模块导出的是**对象引用**（ESM 命名空间除外是冻结的），所以运行期可以改别人的模块——这就是 **monkey patching**。它能救急（打补丁、测试桩），也会破坏类型安全、缓存假设和可预测性。

⬅️ [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/05-ESM与CJS的差异及互操作|05 ESM 与 CJS 的差异及互操作]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/00-第2章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/07-TypeScript编译与模块配置|07 TypeScript 编译与模块配置]] ➡️

---

## 🎯 为什么"改别人"能成功

因为模块系统只缓存**导出的引用**：你 `import` 到的是那个对象/函数，谁拿着同一引用，谁就能改。CJS 的 `module.exports` 是普通对象；ESM 的**命名空间对象是密封的**，但导出的对象内部属性仍可改，导出函数本身也可原地打补丁（只是不能替换绑定）。

```js
// logger.js
export function log(msg) { console.log(`[LOG] ${msg}`) }
export default { log }                    // 默认导出的是一个对象
```

```js
// patch.js
import logger, { log } from './logger.js'
import * as ns from './logger.js'

ns.log = () => {}
// ❌ TypeError: Cannot assign to read only property 'log' of object '[object Module]'

logger.log = (msg) => console.log(`[PATCHED] ${msg}`)   // ✅ 改对象内部属性有效
log('hello')                                             // 仍走原函数：命名导出是绑定，不是对象属性
```

![[书籍阅读/NodeJs Design Patterns/第2章 模块系统/img/图2-8-monkey-patching导出.webp|540]]

*图 2.8　`replaceLogger3.js` 修改 default 导出对象的 `log` 成员：所有已导入同一对象的模块立即看到补丁（原书 Figure 2.8）*

## 💻 代码落地：三种常见用法

**① 打补丁（热修复老库 Bug）**

```js
// fix.js —— 必须在业务代码"使用之前"被导入，通常放入口最顶部
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

const legacy = require('some-legacy-lib')
const original = legacy.parse
legacy.parse = function (input, opts) {
  if (typeof input !== 'string') input = String(input)     // 补一个老库没处理的边界
  return original.call(this, input, opts)
}
```

**② 中间件式"替换默认实现"（依赖注入的穷人版）**

```js
// cache.js —— 允许测试替换底层实现，也是"小接口"的用法（见第 1 章）
let store = new Map()
export const get = (k) => store.get(k)
export const set = (k, v) => store.set(k, v)
export function __setStoreForTests(fake) { store = fake }   // 只给测试用的后门
```

```js
// app.test.js
import { __setStoreForTests, set, get } from './cache.js'
__setStoreForTests({ data: new Map(), get(k) { return this.data.get(k) }, set(k, v) { this.data.set(k, v) } })
```

**③ 观察 / 劫持调用（APM、日志）**

```js
// 给模块里所有导出函数自动加"耗时日志"
export function instrument(mod, label) {
  for (const [name, fn] of Object.entries(mod)) {
    if (typeof fn !== 'function' || name === 'default') continue
    mod[name] = (...args) => {
      const t = performance.now()
      try { return fn(...args) }
      finally { console.log(`${label}.${name} ${(performance.now() - t).toFixed(1)}ms`) }
    }
  }
}
```

## 🧩 书中案例：TypeScript 类型安全被谁打破

```ts
// logger.ts
export function log(msg: string) { console.log(msg) }

// patch.ts —— TS 编译期完全正常
import * as logger from './logger.js'
// @ts-expect-error  只读命名空间不能赋值，但下面这种"改默认导出对象"TS 也拦不住
import loggerDefault from './logger.js'
;(loggerDefault as any).log = (m: number) => console.log(m)
```

书里指出关键点：**TypeScript 的类型是编译期的，运行时对象被谁改过它不知道**。如果 `logger.d.ts` 声明 `log(msg: string): void`，而运行时被换成接受 `number` 甚至完全不兼容的实现，编译器还会愉快地放行错误调用。因此：

> [!warning] 什么时候不该 monkey patch
> 1. **库代码里**：你的补丁会污染所有使用者的运行时，且升级依赖后行为漂移。
> 2. **有正式扩展点时**：优先用配置项、hook、适配器（[[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/04-Adapter模式|Adapter 模式]]）或依赖注入（[[书籍阅读/NodeJs Design Patterns/第7章 创建型设计模式/04-依赖注入DI|DI]]）。
> 3. **ESM 命名导出**：改不动（只读），只能改默认导出的对象成员——写补丁前先确认目标导出形态。

## ⚠️ 边界与坑

> [!warning] 四个隐蔽副作用
> - **补丁生效顺序敏感**：`import` 会被提升，想"先补丁后使用"得靠独立的 `fix.js` 作为入口的第一条导入，或放进 `--import` 预加载。
> - **`export` 的是绑定**：对方 `export function f(){}` 时，你改 `mod.f` 影响不到 `import { f }` 的调用者。
> - **删缓存 + 重载**：`delete require.cache[id]` 后重新 `require` 得到的是新实例，旧引用上的补丁不再共享（见 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/04-CommonJS机制|04 CommonJS 机制]]）。
> - **类型声明不同步**：打补丁后要在 `.d.ts` 里合并声明（module augmentation），否则团队里其他人只看到旧签名。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | ESM 命名空间对象不可改写 | 命名导出只读 | 官网 ESM 文档：Module Namespace Exotic Object 的属性不可写、不可配置 | 一致 |
> | CJS 导出对象可被修改 | `module.exports` 是普通对象 | 官网无专门条目，属 JS 对象语义 | 非 Node 核心（语言语义） |
> | 预加载模块 | 通过入口顺序保证补丁先生效 | 官网 CLI 提供 `--import`（ESM）/ `--require`（CJS）预加载 | 官网补充更可靠的机制 |
>
> 官方出处：[Module namespace exotic object](https://tc39.es/ecma262/#sec-module-namespace-exotic-objects) ｜ [--import](https://nodejs.org/api/cli.html#--importmodule)

> [!quote]- 🧠 自测 3 题
> **Q1：** 为什么 `ns.log = fn` 在 ESM 里报错，但 `loggerDefault.log = fn` 可以？
> **A1：** `ns` 是模块命名空间对象，规范规定其属性不可写；`loggerDefault` 只是被导出的普通对象，改它内部属性不受限。
>
> **Q2：** 为什么 monkey patch 会破坏 TypeScript 的类型安全？
> **A2：** 类型检查只在编译期依据声明文件，运行时对象被替换成不兼容实现后，编译器无从得知，仍按旧签名放行调用。
>
> **Q3：** 想让补丁在业务代码前生效，除了调整 import 顺序还有什么可靠做法？
> **A3：** 用 `node --import ./fix.js app.js`（或 `--require`）在加载入口前预加载补丁模块。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第2章 模块系统/03-ESM解析与三阶段加载|03 ESM 解析与三阶段加载]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第2章 模块系统/05-ESM与CJS的差异及互操作|05 ESM 与 CJS 的差异及互操作]]、[[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/01-Proxy模式与实现技术|01 Proxy 模式与实现技术]] ｜ **易混**：[[书籍阅读/NodeJs Design Patterns/第7章 创建型设计模式/04-依赖注入DI|04 依赖注入 DI]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/05-ESM与CJS的差异及互操作|05 ESM 与 CJS 的差异及互操作]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/00-第2章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/07-TypeScript编译与模块配置|07 TypeScript 编译与模块配置]] ➡️
