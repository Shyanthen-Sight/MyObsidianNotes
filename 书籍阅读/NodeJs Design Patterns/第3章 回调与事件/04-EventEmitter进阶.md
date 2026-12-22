---
title: 04 EventEmitter 进阶：可观察对象、泄漏与同步/异步事件
tags: [Node.js, 读书总结, EventEmitter, 内存泄漏]
book: Node.js Design Patterns 4e
chapter: 3
section: 04
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 04 · EventEmitter 进阶：可观察对象、泄漏与同步/异步事件

> [!quote] 一句话核心
> 用 EventEmitter 有三处最容易出事：**把任意对象"事件化"时的接口设计**、**监听器只增不减导致的内存泄漏**、以及**`emit` 同步执行带来的时序与异常穿透**。

⬅️ [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/03-EventEmitter基础与错误传播|03 EventEmitter 基础与错误传播]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/00-第3章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/05-回调与事件的对比与组合|05 回调与事件的对比与组合]] ➡️

---

## 🧩 让任意对象可观察：返回 `this` 的链式接口

```js
// 把 EventEmitter 的能力"挑几个"挂到自己的对象上，而不是继承
import { EventEmitter } from 'node:events'

class Account {
  #emitter = new EventEmitter()
  constructor(owner) { this.owner = owner; this.balance = 0 }

  on(evt, fn) { this.#emitter.on(evt, fn); return this }          // 返回 this 支持链式
  #emit(evt, ...args) { this.#emitter.emit(evt, ...args) }

  deposit(n) {
    this.balance += n
    this.#emit('deposit', n, this.balance)
    if (this.balance < 0) this.#emit('overdraft', this.balance)
  }
}

new Account('Ada')
  .on('deposit', (n, bal) => console.log(`+${n} → 余额 ${bal}`))
  .on('overdraft', (bal) => console.warn(`透支 ${bal}`))
  .deposit(100)
```

## 💥 内存泄漏：监听器只增不减

```js
// ❌ 每次请求都新增监听器，从不移除；长连接/长期运行的服务里堆成山
app.get('/price/:sku', (req, res) => {
  priceFeed.on('tick', (quote) => {            // 每个请求 +1 个监听器
    if (quote.sku === req.params.sku) res.json(quote)
  })
})

// ✅ 正确：监听 → 用完解绑；或使用 once；或给每个连接建独立 emitter
app.get('/price/:sku', (req, res) => {
  const onTick = (quote) => {
    if (quote.sku !== req.params.sku) return
    priceFeed.off('tick', onTick)              // 达成目标就解绑
    res.json(quote)
  }
  priceFeed.on('tick', onTick)
  req.on('close', () => priceFeed.off('tick', onTick))   // 客户端断开也要清理
})
```

```bash
# Node 默认在单个 emitter 上超过 10 个监听器时打印警告，提示可能泄漏
node app.js
# MaxListenersExceededWarning: Possible EventEmitter memory leak detected.
#   11 tick listeners added to [EventEmitter]. MaxListeners is 10. Use emitter.setMaxListeners() to increase limit
```

`setMaxListeners(0)` 只是**关掉警告**，不是解决问题。若确实需要很多监听器（如一个广播器给上百个订阅者），应该拆成多级分发或给每个订阅者单独的 emitter。

## ⏱️ 同步事件还是异步事件

```js
// 方式 A：emit 同步调用（默认）—— 监听器立即在 emit 的栈里执行
emitter.emit('data', chunk)

// 方式 B：用 setImmediate 异步化 —— 等当前操作彻底结束再通知，避免"重入"
function emitAsync(emitter, evt, ...args) {
  setImmediate(() => emitter.emit(evt, ...args))
}
```

| 维度 | 同步 emit | 异步 emit |
| :--- | :--- | :--- |
| 可预测性 | 顺序确定，但触发点会"插队"执行你的代码 | 不插队，调用方先跑完 |
| 重入风险 | 监听器里再调触发方法 → 递归/状态不一致 | 天然隔离 |
| 异常 | 监听器抛错冒给 `emit` 的调用者 | 冒到事件循环顶层（需自己兜） |
| 典型使用者 | `EventEmitter`、`stream`、`http` 的多数事件 | 需与 I/O 边界对齐的场合，如 `fs.watch` 回调用 `setImmediate` 批处理变更 |

书里举了 `fs.watch` 的例子：文件系统通知可能同步/合并触发，libuv 一侧会把一次事件循环里的多次变更**去重后**再在下一轮 `setImmediate` 里发出，避免调用方在一次 `emit` 里被刷屏，也避免回调在不可控的栈深里执行。

## ⚠️ 另外两个实用点

> [!warning] captureRejections：别让 async 监听器静默失败
> ```js
> const bus = new EventEmitter({ captureRejections: true })   // v13.4+ 可用
> bus.on('error', (e) => console.error('异步监听器出错', e))
> bus.on('save', async () => { await db.write() })            // 抛错会被捕获并转成 error 事件
> bus.emit('save')
> ```
> 不开这个选项时，async 监听器里的 rejection 无人处理，最终以 `unhandledRejection` 形式冒出，可能让进程退出。也可全局设置 `EventEmitter.captureRejections = true`。

> [!warning] 监听器泄漏的体检清单
> - 是否在请求/连接的粒度上注册了监听，却没在 `close` / `error` / 完成时解绑？
> - 是否对同一个 emitter 反复 `on` 同一个函数？（同一函数重复注册也会累加）
> - 是否 `removeAllListeners()` 把别人注册的也误删了？（库代码里尤其危险）
> - 长生命周期 emitter 被短生命周期对象引用捕获（闭包持有大对象）时，即使解绑也要确认引用被释放。

## 🧩 事件化与回调的组合：结果用事件、单次用回调

```js
// 一次性的结果 → 回调；过程性的通知 → 事件。两者可以组合：
class Uploader extends EventEmitter {
  upload(file, cb) {
    const req = startRequest(file)
    req.on('progress', (p) => this.emit('progress', p))    // 过程事件转发
    req.on('error', (err) => cb(err))                       // 终态交给回调
    req.on('end', (res) => cb(null, res))
  }
}
```

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | 默认最大监听器数 | 10，超出打印警告 | `emitter.getMaxListeners()` 默认 10；`events.defaultMaxListeners` 可全局改 | 一致 |
> | `captureRejections` | 捕获 async 监听器的 rejection 并转发给 `error` | 官网 events 文档：构造选项或全局开关，均可 | 一致 |
> | `fs.watch` 的事件去重 | 用 setImmediate 合并一轮内变更 | 官网 `fs.watch` 说明不保证事件精确性与顺序，建议用 `fs.watchFile` 或轮询兜底 | 书为简化 |
>
> 官方出处：[EventEmitter: captureRejections](https://nodejs.org/api/events.html#capturerejections) ｜ [events.defaultMaxListeners](https://nodejs.org/api/events.html#eventsdefaultmaxlisteners)

> [!quote]- 🧠 自测
> **Q1：** 为什么"每个 HTTP 请求 `feed.on('tick', ...)`"会泄漏？两种修法各是什么？
> **A1：** 请求结束后监听器仍留在 emitter 上，闭包还持有 `res`；修法：在达成条件/连接关闭时 `off`，或每个连接用独立 emitter 随连接销毁。
>
> **Q2：** `emit` 同步执行会带来什么两类问题？怎么变成异步？
> **A2：** 监听器会插队到当前调用栈中（重入、状态不一致），异常也会冒给 `emit` 调用方；用 `setImmediate(() => emitter.emit(...))` 异步化。
>
> **Q3：** `async` 监听器里抛错会怎样？如何统一处理？
> **A3：** 变成未处理的 rejection；开启 `captureRejections` 后会被捕获并作为 `error` 事件交给 `error` 监听器。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/03-EventEmitter基础与错误传播|03 EventEmitter 基础与错误传播]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/05-回调与事件的对比与组合|05 回调与事件的对比与组合]]、[[书籍阅读/NodeJs Design Patterns/第6章 流/02-Readable可读流|02 Readable 可读流]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/03-EventEmitter基础与错误传播|03 EventEmitter 基础与错误传播]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/00-第3章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/05-回调与事件的对比与组合|05 回调与事件的对比与组合]] ➡️
