---
title: 01 回调模式、CPS 与 Zalgo
tags: [Node.js, 读书总结, 回调, 异步]
book: Node.js Design Patterns 4e
chapter: 3
section: 01
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 01 · 回调模式、CPS 与 Zalgo

> [!quote] 一句话核心
> **CPS（延续传递风格）** 把"下一步做什么"作为参数传给函数，于是"结果出来之后"的代码可以不在当前调用栈里；而一个回调**有时同步、有时异步**调用（Zalgo），会让调用方无法预测执行顺序——这是 Node 回调第一号毒瘤。

⬅️ [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/00-第3章导读|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/02-Node回调约定|02 Node.js 回调约定]] ➡️

---

## 🎯 CPS：把"后续"交出去

```js
// 直接风格（同步）：调用方拿到返回值，自己决定下一步
function addSync(a, b) { return a + b }
const sum = addSync(1, 2)
console.log(sum)

// CPS（延续传递风格）：函数不返回结果，而是把结果"喂"给回调
function addCps(a, b, done) {
  done(a + b)                 // 同步 CPS：done 在同一个调用栈里被调用
}
addCps(1, 2, (sum) => console.log(sum))
```

```js
// 异步 CPS：结果不是现在就有，回调被"存起来"，等 I/O 就绪再执行
import { readFile } from 'node:fs'

readFile('./big.log', 'utf8', (err, data) => {
  if (err) return console.error('读取失败:', err.message)
  console.log('读到', data.length, '字符')
})
console.log('这行先执行')     // 证明回调不在当前栈里
```

![[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/img/图3-1-异步函数调用控制流.webp|560]]

*图 3.1　异步函数调用的控制流：调用返回 → 主线程继续做别的 → I/O 完成 → 回调从事件队列被取出执行（原书 Figure 3.1）*

**非 CPS 回调**也常见：`Array.prototype.map(fn)`、`setTimeout(fn, 0)` 里的 `fn` 只接收"通知"，不负责传递结果——它们是回调，但不是 CPS。

## ⚡ Zalgo：回调有时同步、有时异步

```js
// ❌ 不一致的函数：缓存命中走同步，未命中走异步
const cache = new Map()
function getPrice(sku, cb) {
  if (cache.has(sku)) {
    return cb(null, cache.get(sku))        // 同步调用回调！
  }
  setTimeout(() => {                       // 异步调用回调
    const price = Math.random() * 100
    cache.set(sku, price)
    cb(null, price)
  }, 10)
}
```

```js
// 调用方的代码因此"时好时坏"
let loaded = false
getPrice('A100', (err, p) => { loaded = true })
// 缓存未命中：异步 → loaded 仍是 false
// 缓存命中：同步 → loaded 已是 true
console.log(loaded)          // true 或 false，取决于缓存状态 → 不可预测
```

书里的原话大意是：这种不确定性叫 **releasing Zalgo**，你放出了一个"顺序随机"的恶魔。真实事故长这样：

```js
// 经典翻车：用缓存库替掉原来的异步接口
function getUser(id, cb) {
  cache.get(id, (err, hit) => {           // 某些实现会同步回调！
    if (hit) return cb(null, hit)
    db.load(id, cb)
  })
}

let token
getUser(7, (err, user) => { token = user.token })
if (token) start(token)        // 指望回调一定还没执行
```

## 💻 修复：保证异步性的三种写法

```js
// ① 用 process.nextTick 推迟到当前操作结束之后（Node 特有，最快）
function getPriceFixed(sku, cb) {
  if (cache.has(sku)) {
    process.nextTick(cb, null, cache.get(sku))   // 下一个 tick 再调用
    return
  }
  fetchFromDb(sku, cb)
}

// ② queueMicrotask（跨平台、语言层）
function defer(cb, ...args) { queueMicrotask(() => cb(null, ...args)) }

// ③ setImmediate：放到 check 阶段，比 nextTick 更"晚"，适合怕饿死 I/O 的场合
function deferLater(cb, ...args) { setImmediate(() => cb(null, ...args)) }
```

| 手段 | 执行时机 | 适用 |
| :--- | :--- | :--- |
| 设计上不自带同步分支 | 永远走 I/O 或定时器 | 最优，从源头消除不一致 |
| `process.nextTick` | 当前操作结束后、微任务前 | Node 内部常用；递归会饿死 I/O（见 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/06-Node.js运行机制\|06 运行机制]]） |
| `queueMicrotask` | 微任务队列 | 跨运行时的标准写法 |
| `setImmediate` | 本轮 poll 结束后的 check 阶段 | 需要"让出一次完整循环"时 |

> [!warning] 另一个常见错：把同步函数当回调传
> `arr.map(fs.readFileSync)`、`setTimeout(compute(), 0)`（当场调用）都属此类。检查法：确认参数位置要的是"函数本身"，不是"函数调用结果"。

## 🔧 何时仍应使用同步 API

书里并不一刀切反对同步函数：**CLI 工具、构建脚本、启动时只读一次配置**，用 `readFileSync` 更直白；写进共享模块或网络服务时，函数一旦可能同步阻塞或同步回调，就必须遵守"要么全同步要么全异步"的一致约定。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | `process.nextTick` 语义 | 在当前操作结束后、事件循环继续前执行回调 | 官网：nextTick 队列在当前操作完成后、事件循环继续前被处理；递归调用会导致 I/O 饥饿 | 一致 |
> | `setImmediate` 时机 | 在 poll 阶段之后的 check 阶段执行 | 官网事件循环文档一致 | 一致 |
> | `queueMicrotask` | 书中作为替代方案提及 | 官网 globals 文档提供 `queueMicrotask(callback)` | 一致 |
>
> 官方出处：[Understanding process.nextTick()](https://nodejs.org/en/learn/asynchronous-work/understanding-processnexttick) ｜ [queueMicrotask](https://nodejs.org/api/globals.html#queuemicrotaskcallback)

> [!quote]- 🧠 自测 3 题
> **Q1：** 什么是 CPS？它和普通回调的区别是什么？
> **A1：** CPS 把后续逻辑作为函数参数传入，函数用调用该函数代替返回结果；普通回调只是"通知"，不承担传递返回值。CPS 回调可以是同步也可以是异步。
>
> **Q2：** 为什么"缓存命中同步回调、未命中异步回调"是危险的？
> **A2：** 调用方在调用之后紧跟的代码能否看到回调产生的效果取决于缓存状态，顺序不可预测，容易出现偶现 bug。
>
> **Q3：** 把一个函数改成"永远异步回调"，最直接的两行改法是什么？
> **A3：** 把同步分支的 `cb(...)` 换成 `process.nextTick(cb, ...)` 或 `queueMicrotask(() => cb(...))`。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/06-Node.js运行机制|06 Node.js 运行机制]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/02-Node回调约定|02 Node.js 回调约定]] ｜ **易混**：[[书籍阅读/NodeJs Design Patterns/第4章 回调异步控制流/01-异步挑战与回调纪律|01 异步挑战与回调纪律]]

⬅️ 🏠 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/00-第3章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/02-Node回调约定|02 Node.js 回调约定]] ➡️
