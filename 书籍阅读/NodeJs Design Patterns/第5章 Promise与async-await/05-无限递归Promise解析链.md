---
title: 05 无限递归 Promise 解析链
tags: [Node.js, 读书总结, Promise, 陷阱]
book: Node.js Design Patterns 4e
chapter: 5
section: 05
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 05 · 无限递归 Promise 解析链

> [!quote] 一句话核心
> Promise 的 `resolve` 不只是"赋值"，它会**递归地解析 thenable**（Promise Resolution Procedure）。如果你喂给它一个"永远解析出下一个 thenable"的对象，解析永远不会结束：**不抛错、不崩栈，而是微任务队列被塞满、事件循环被饿死**。

⬅️ [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/04-async-await与错误处理|04 async/await 与错误处理]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/00-第5章导读|本章导读]] ｜ 下一章 [[书籍阅读/NodeJs Design Patterns/第6章 流/00-第6章导读|第6章 流]] ➡️

---

## ⚙️ 解析过程为什么会递归

```js
// Promise 落定规则（简化）：resolve(x) 时
// 1) x 是 Promise/thenable → 调用 x.then 继续等它落定
// 2) x 是普通值 → fulfilled(x)
// 3) x 就是自己 → TypeError（Promise 规范专门拦了这个）

const p = new Promise((resolve) => resolve(p))     // TypeError: Chaining cycle detected
```

出问题的是第 1 条的"继续等"：

```js
// ❌ 一个永远解析不完的 thenable：每次被采用，都吐出下一个 thenable
function endless() {
  return {
    then(onFulfilled) {
      onFulfilled(endless())      // 解析出"另一个永远解析不完的 thenable"
    },
  }
}
Promise.resolve(endless())        // 进程 CPU 100%，永远 pending，且没有任何报错
```

```text
微任务队列： [resolve(next)][resolve(next)][resolve(next)] ... 无限追加
定时器 / I/O ：永远轮不到（见第 1 章事件循环：每轮要先清空微任务）
```

## 💻 它和"正常的长链"有什么区别

```js
// 正常链：由 await / then 串起来，每步之间有明确落定，能中断、能报错
async function ok() {
  let v = 1
  for (let i = 0; i < 1e6; i++) v = await Promise.resolve(v + 1)
  return v
}

// 病态链：不经过 then 的"结果传递"，只在 resolve 内部一层层采用 thenable
// 没有外界可见的中间 Promise，调用方拿不到句柄去取消或判超时
```

| 对比 | 正常长链 | 无限解析链 |
| :--- | :--- | :--- |
| 是否有外部句柄 | 有（每步返回 Promise） | 只有一个永远 pending 的外部 Promise |
| 错误/取消 | 可 catch、可 AbortSignal | 无法插入 |
| CPU | 交替让出 | 微任务持续占满 |

## ⚠️ 工程上怎么防

> [!warning] 三条实用建议
> 1. **别把"第三方 thenable"直接喂给 `resolve`**：比如一些老库的 "Promise-like" 对象，或手写的 `then(onFulfilled)` 实现。先 `Promise.resolve` 观察，或包一层转换函数。
> 2. **自己封装 thenable 时保证"最终落到普通值"**：`then` 里 `onFulfilled` 只接收最终数据，不要传回另一个同类型的 thenable。
> 3. **识别特征**：进程 100% CPU、只有一个 Promise 永远不 settle、内存稳定但 `process._getActiveHandles()` 很安静——考虑是微任务饥饿而不是死循环。

## 🧩 和 `captureRejections`、`unhandledRejection` 的关系

解析链卡死时**没有任何 rejection**，所以 `unhandledRejection`、`captureRejections` 都不会触发；想发现它只能靠外部监控（事件循环延迟探针）：

```js
// 事件循环延迟探针：每隔 500ms 看定时器是否按时触发（第 1 章那个探针的复用）
let last = Date.now()
setInterval(() => {
  const lag = Date.now() - last - 500
  if (lag > 200) console.warn(`事件循环延迟 ${lag}ms，可能被微任务饿死`)
  last = Date.now()
}, 500)
```

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | 解析过程递归采用 thenable | 可能在 thenable 上无限递归 | Promise Resolution Procedure 属 ECMAScript 规范，Node 无独立条目 | 非 Node 核心 |
> | 自我解析 | 抛 `TypeError`（Chaining cycle） | V8 实现与规范一致 | 一致 |
> | 是否报错 | 饥饿时不报错、不退出 | 官网事件循环文档说明微任务在每轮阶段切换时被清空，持续占满会阻塞后续阶段 | 一致 |
>
> 官方出处：[事件循环与微任务](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick) ｜ [Promise Resolution Procedure](https://tc39.es/ecma262/#sec-promise-resolve-functions)

> [!quote]- 🧠 自测
> **Q1：** 为什么无限嵌套 thenable 不会栈溢出？
> **A1：** 解析过程由微任务驱动、每步返回后继续，不是在一条同步调用栈里无限递归；所以表现为微任务队列不断增长、事件循环被饿死。
>
> **Q2：** 与 Promise 解析自身的 `TypeError` 有何不同？
> **A2：** 规范专门拦截"解析结果就是它自己"这种环并抛错；而无尽 thenable 每次都产出新对象，构不成"自环"，于是合法地无限继续。
>
> **Q3：** 为什么这种故障难以被 `unhandledRejection` 发现？怎么发现？
> **A3：** 它一直 pending，没有 rejection 事件；靠事件循环延迟监控/CPU 观察等外部探针发现。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/01-Promise概念与API|01 Promise 概念与 API]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/06-Node.js运行机制|06 Node.js 运行机制]]、[[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/03-串行并发与限流|03 串行、并发与限流]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/04-async-await与错误处理|04 async/await 与错误处理]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/00-第5章导读|本章导读]] ｜ 下一章 [[书籍阅读/NodeJs Design Patterns/第6章 流/00-第6章导读|第6章 流]] ➡️
