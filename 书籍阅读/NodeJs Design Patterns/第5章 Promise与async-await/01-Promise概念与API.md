---
title: 01 Promise 概念与 API
tags: [Node.js, 读书总结, Promise, 异步]
book: Node.js Design Patterns 4e
chapter: 5
section: 01
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 01 · Promise 概念与 API

> [!quote] 一句话核心
> Promise 是**异步结果的占位符 + 状态机**：`pending → fulfilled / rejected`，一旦落定不可更改。它把回调里的"结果与错误"变成值，于是可以用 `then` 链、用组合子、用 `try/catch` 统一处理。

⬅️ [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/00-第5章导读|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/02-创建Promise与promisify|02 创建 Promise 与 promisify]] ➡️

---

## ⚙️ 三态与两个回调

```mermaid
stateDiagram-v2
    [*] --> Pending
    Pending --> Fulfilled: resolve(value)
    Pending --> Rejected: reject(reason)
    Fulfilled --> Fulfilled: then 的结果继续向下传
    Rejected --> Rejected: 直到被 catch 捕获
```

```js
const p = new Promise((resolve, reject) => {
  // 执行器同步执行；调用 resolve/reject 决定落定
  setTimeout(() => resolve('done'), 100)
})

p.then(
  (v) => console.log('成功', v),        // 第 1 个参数：onFulfilled
  (e) => console.error('失败', e)       // 第 2 个参数：onRejected（只捕获本 Promise 的拒绝）
).finally(() => console.log('无论成败'))
```

| 要点 | 说明 |
| :--- | :--- |
| 状态不可逆 | 第一次 `resolve`/`reject` 生效，之后忽略；`resolve` 之后再 `throw` 也不会变 rejected |
| `then` 返回**新 Promise** | 链式调用因此可以逐级变换值 / 恢复错误 |
| 不传回调则透传 | `.then(v => v)` 与 `.catch(e => { throw e })` 语义 |
| 回调是微任务 | `then` 回调总在同步代码之后、下一个 macrotask 之前执行 |

```js
// 值会沿链变换；抛错会跳跃到最近的 catch，再往下恢复正常链
Promise.resolve(1)
  .then((n) => n + 1)
  .then((n) => { throw new Error('boom') })
  .then(() => console.log('被跳过'))
  .catch((e) => { console.log('捕获', e.message); return '恢复值' })
  .then((v) => console.log('继续', v))   // 继续 恢复值
```

## 🧩 Promises/A+ 与 thenable

**thenable** 就是"有 `then(onFulfilled, onRejected)` 方法的对象"。Promise 的 `resolve` 接受 thenable 并**采用**它的状态（assimilation）：

```js
// 自己写一个 thenable，Promise 照样认
const thenable = {
  then(resolve) { setTimeout(() => resolve(42), 10) }
}
Promise.resolve(thenable).then((v) => console.log(v))   // 42

// 这就是"链式返回 Promise 会被自动展平"的原因
Promise.resolve(1).then(() => Promise.resolve(2)).then((v) => console.log(v))   // 2
```

Promises/A+ 规范定义的是**怎么判断 Promise、`then` 的行为、回调调用时机**（异步、至多一次、`this` 为 undefined 等）；`Promise.all`、`catch`、`finally` 等是 ES 规范补充的 API。

## 📚 Promise 常用 API 速查

```js
const sleep = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms))

// all：全部成功才成功，任一失败立刻失败
await Promise.all([sleep(10, 'a'), sleep(20, 'b')])          // ['a', 'b']

// allSettled：等全部落定，返回每项 {status, value|reason}，不会抛
await Promise.allSettled([sleep(10, 'a'), Promise.reject(new Error('x'))])

// race：第一个落定的（成功或失败）决定结果
await Promise.race([sleep(100, 'slow'), sleep(10, 'fast')])  // 'fast'

// any：第一个**成功**的；全部失败时抛 AggregateError
await Promise.any([Promise.reject(new Error('x')), sleep(10, 'ok')])   // 'ok'

// withResolvers：把 resolve/reject 拿出来，适合"外部事件驱动"的桥接
const { promise, resolve, reject } = Promise.withResolvers()
server.listen(3000, () => resolve(server))
await promise
```

| API | 失败时 | 典型用途 |
| :--- | :--- | :--- |
| `all` | 立刻 reject | 并行取多份必需数据 |
| `allSettled` | 不 reject | 批量任务，需要每项结果 |
| `race` | 第一个 reject 就 reject | 超时控制 |
| `any` | 全失败才 reject（AggregateError） | 多来源取最快成功结果 |
| `withResolvers` | — | 把非 Promise 回调式 API 桥接成 Promise |

```js
// 超时模式：race + 定时拒绝
function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    sleep(ms).then(() => { throw new Error(`超时 ${ms}ms`) }),
  ])
}
```

> [!warning] 常见误区
> - **`then` 里忘记 return**：链断了，下一个 `then` 拿到 `undefined`。
> - **在 `then` 里 `throw` 误以为会同步抛**：它变成新 Promise 的 rejection。
> - **不挂 `.catch` 的 Promise**：成为 `unhandledRejection`，Node 默认可能终止进程。
> - **`new Promise(async (resolve) => {...})`**：执行器里 `throw` 不会自动 reject，务必避免。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | Promise 状态与落定规则 | 三态，不可逆 | 属 ECMAScript 规范；Node 无独立条目 | 非 Node 特有 |
> | `Promise.withResolvers` | 未作为重点 | V8 / Node 22+ 已提供（ES2024） | 官网补充 |
> | `unhandledRejection` 默认策略 | Node 默认打印警告，未来将终止进程 | 官网 `--unhandled-rejections` 默认 `throw`，进程以非零码退出（Node 15+ 起） | 书略旧 |
>
> 官方出处：[Process: unhandledRejection](https://nodejs.org/api/process.html#event-unhandledrejection) ｜ [MDN: Promise](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise)

> [!quote]- 🧠 自测
> **Q1：** `resolve` 之后再 `throw` 会怎样？
> **A1：** 无效。Promise 已经 fulfilled，错误被吞掉（执行器内的异常只有第一次落定前有效）。
>
> **Q2：** `Promise.all` 与 `Promise.allSettled` 的区别是什么？
> **A2：** `all` 在任一输入 reject 时立即 reject；`allSettled` 等全部落定并返回每项状态与结果。
>
> **Q3：** `race` 和 `any` 哪个适合"多镜像站争抢最快成功响应"？
> **A3：** `any`。`race` 遇到最快的是失败也直接 reject；`any` 会忽略失败，取第一个成功。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/05-回调与事件的对比与组合|05 回调与事件的对比与组合]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/02-创建Promise与promisify|02 创建 Promise 与 promisify]]、[[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/03-串行并发与限流|03 串行、并发与限流]]

⬅️ 🏠 [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/00-第5章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/02-创建Promise与promisify|02 创建 Promise 与 promisify]] ➡️
