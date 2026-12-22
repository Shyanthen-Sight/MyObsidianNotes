---
title: 03 ESM 解析与三阶段加载
tags: [Node.js, 读书总结, 模块系统, ESM]
book: Node.js Design Patterns 4e
chapter: 2
section: 03
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 03 · ESM 解析与三阶段加载

> [!quote] 一句话核心
> ESM 加载分三步：**构造（解析 + 取源码）→ 实例化（把 import 连到 export 的同一块内存）→ 求值（跑代码）**。正因为"先连好再执行"，ESM 才有活链接、能处理循环依赖、支持顶层 `await`。

⬅️ [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/02-ESM语法与模块标识符|02 ESM 语法与模块标识符]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/00-第2章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/04-CommonJS机制|04 CommonJS 机制]] ➡️

---

## ⚙️ 三阶段总览

```mermaid
flowchart LR
    subgraph S1["① 构造 Construction"]
      A1["解析入口"] --> A2["取源码<br/>fs / 网络 / loader"] --> A3["解析为 Module Record<br/>建依赖图"]
    end
    subgraph S2["② 实例化 Instantiation"]
      B1["为每个模块创建<br/>环境记录"] --> B2["把 import 指向<br/>对应 export 的绑定"] 
    end
    subgraph S3["③ 求值 Evaluation"]
      C1["按后序 DFS 执行模块体"] --> C2["遇到顶层 await<br/>挂起，让出事件循环"]
    end
    A3 --> B2 --> C1
```

| 阶段 | 做什么 | 失败时 | 关键性质 |
| :--- | :--- | :--- | :--- |
| 构造 | 找到并读取每个模块的源码，递归处理它的 `import` | 路径写错 → `ERR_MODULE_NOT_FOUND` | 树是静态确定的，只认字面量 |
| 实例化 | 分配变量环境，让 `import` 与 `export` 指同一块内存 | 导入了不存在的名字 → `SyntaxError` | 此时**还没有执行任何一行模块代码** |
| 求值 | 按依赖顺序执行模块体（从叶子到根） | 抛错 → 入口 `import` 失败 | 每个模块**只求值一次** |

![[书籍阅读/NodeJs Design Patterns/第2章 模块系统/img/图2-5-实例化阶段.webp|560]]

*图 2.5　实例化阶段：`main.js`、`counter.js`、`logger.js` 三个模块先各自建环境，再按图连接导入导出（原书 Figure 2.5）*

## 🧩 只读活链接（Live bindings）

```js
// counter.js
export let count = 0
export function inc() { count++ }

// main.js
import { count, inc } from './counter.js'
console.log(count)     // 0
inc()
console.log(count)     // 1 —— main 里没有重新读取操作，看到的就是同一条绑定
```

![[书籍阅读/NodeJs Design Patterns/第2章 模块系统/img/图2-6-链接导入导出.webp|560]]

*图 2.6　`import { log }` 与 `export default log` 指向同一绑定：实例化阶段完成连线，求值阶段只是给这块内存赋值（原书 Figure 2.6）*

**和 CJS 的本质区别**：CJS 的 `require` 返回导出对象的**浅拷贝引用**（当时已存在的属性值），之后对方 `module.exports.x = 2` 不会反映到你解构出来的变量；ESM 则是链接，导出方一变，导入方立刻可见。这也解释了为什么 ESM 里 `export let x` 能"被外部看到更新"。

## 🔄 循环依赖怎么解

![[书籍阅读/NodeJs Design Patterns/第2章 模块系统/img/图2-2-循环依赖.webp|460]]

*图 2.2　循环依赖：a.js 与 b.js 互相 import，依赖图出现环（原书 Figure 2.2）*

```js
// a.js
import { b } from './b.js'
export const a = 'A'
export function useB() { return b }

// b.js
import { a } from './a.js'
export const b = 'B'
export function useA() { return a }     // 不在模块顶层调用就行
```

```bash
node main.js    # main.js 只写 import './a.js'
# 求值顺序：深度优先，先到 b.js
# b.js 执行时 a 还是未初始化(TDZ) → 所以顶层不能读 a
# 但函数体内读 a 没问题：真正调用时 a.js 早已求值完成
```

![[书籍阅读/NodeJs Design Patterns/第2章 模块系统/img/图2-3-ESM循环依赖解析.webp|520]]

*图 2.3　ESM 循环依赖的解析：两侧都先完成实例化（连线），再按 DFS 后序求值；错误只发生在"提前读未初始化的绑定"（原书 Figure 2.3）*

> [!warning] 循环依赖里的 TDZ 陷阱
> 「拆环」的常规做法见下图：把共享部分下沉为第三个模块，依赖图就变回无环的线性结构（原书图 2.4）。
>
> ![[书籍阅读/NodeJs Design Patterns/第2章 模块系统/img/图2-4-去环的线性视图.webp|520]]
>
> *图 2.4　去环后的线性视图（原书 Figure 2.4）*
> `ReferenceError: Cannot access 'a' before initialization` 不是"导入失败"，而是**你在 `a.js` 求值完成之前就从 `b.js` 读了它的绑定**。解决办法：只在函数体里用，或把共享部分抽成第三个模块 `shared.js`，让依赖图变成无环的线性结构（原书图 2.4）。


![[书籍阅读/NodeJs Design Patterns/第2章 模块系统/img/图2-7-求值阶段.webp|520]]

*图 2.7　求值阶段：按"深度优先后序"执行模块体——先求值叶子依赖，再回到入口（原书 Figure 2.7）*

## ✨ 顶层 await：为什么 ESM 才可能有

因为求值阶段可以**挂起**：

```js
// config.js —— 在 ESM 里可以等真正拿到配置再导出
const res = await fetch('https://api.example.com/config')
export const config = await res.json()

// app.js —— 依赖它的模块会等它求值完
import { config } from './config.js'
console.log(config.port)
```

```js
// 动态导入 + 顶层 await：按条件选实现
const driver = process.env.DB === 'pg' ? './pg.js' : './sqlite.js'
const { createPool } = await import(driver)
export const pool = createPool()
```

官网提醒：顶层 `await` 只阻塞**同一图里的兄弟分支**，会把整批依赖一起拖住；库代码里滥用会让所有导入者背上延迟，推荐只在入口或明确的初始化模块里使用。CJS 的 `require()` 无法挂起，这也是它不能直接 `require` 一个含顶层 await 的 ESM 的原因（见 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/05-ESM与CJS的差异及互操作|05 ESM 与 CJS 的差异及互操作]]）。

## ⚠️ 边界与坑

> [!warning] 解析阶段就能报错 vs 运行阶段才报错
> - **拼错导出名**：`import { loger } from './logger.js'` 在**实例化**阶段就 `SyntaxError`，不用等到运行——这是静态图的好处。
> - **拼错路径**：构造阶段就 `ERR_MODULE_NOT_FOUND`。
> - **动态 `import()`**：上述两类检查推迟到调用时，错了只能在 `try/catch` 或 `unhandledRejection` 里接。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | 三阶段划分 | 构造、实例化、求值 | 官网 ESM 文档 "Loading phases" 同为这三阶段 | 一致 |
> | 活链接只读 | 导入绑定不能被重新赋值 | 官网：导入绑定的赋值是 `TypeError` | 一致 |
> | 顶层 await 的影响 | 会阻塞依赖图中同层模块的求值 | 官网 Top-level await 章节：兄弟模块与父模块需要等待；并提醒可能造成死锁 | 一致（官网补充"死锁风险"） |
> | 同步 `require` 加载含顶层 await 的 ESM | 未展开 | 官网明确会抛 `ERR_REQUIRE_ASYNC_MODULE` | 书为简化 |
>
> 官方出处：[Loading phases](https://nodejs.org/api/esm.html#loading-phases) ｜ [Top-level await](https://nodejs.org/api/esm.html#top-level-await)

> [!quote]- 🧠 自测 3 题
> **Q1：** ESM 的实例化阶段为什么不需要执行模块代码？
> **A1：** 因为导出名与导入名在语法上已确定，引擎只需为各模块建环境并把导入指向导出的绑定（同一内存地址），赋值留给求值阶段。
>
> **Q2：** 循环依赖中，什么时候会抛 `Cannot access 'x' before initialization`？
> **A2：** 当模块 A 尚未求值完成（绑定处于 TDZ），而先求值的模块 B 在顶层就读取了这个导入绑定时；改为在函数内访问即可避免。
>
> **Q3：** 为什么 CJS 的 `require()` 不能同步加载一个带顶层 `await` 的 ESM？
> **A3：** `require` 是同步函数不能挂起，而顶层 await 会让模块求值变成异步，只能 `ERR_REQUIRE_ASYNC_MODULE`；应改用 `await import()`。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第2章 模块系统/02-ESM语法与模块标识符|02 ESM 语法与模块标识符]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第2章 模块系统/04-CommonJS机制|04 CommonJS 机制]]、[[书籍阅读/NodeJs Design Patterns/第2章 模块系统/06-模块的边界行为与monkey-patching|06 边界行为与 monkey-patching]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/02-ESM语法与模块标识符|02 ESM 语法与模块标识符]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/00-第2章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第2章 模块系统/04-CommonJS机制|04 CommonJS 机制]] ➡️
