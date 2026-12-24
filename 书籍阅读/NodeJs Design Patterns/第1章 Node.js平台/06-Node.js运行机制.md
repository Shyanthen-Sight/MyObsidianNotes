---
title: 06 Node.js 完整运行机制
tags: [Node.js, 读书总结, 事件循环, 运行时]
book: Node.js Design Patterns 4e
chapter: 1
section: 06
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
handwriting-page-id: 6d01c4c3-573d-4427-bfa7-bb6f062667af
---

# 06 · Node.js 完整运行机制

> [!quote] 一句话核心
> Node = **V8（执行 JS）+ libuv（事件循环与 I/O）+ C++ Bindings（桥）+ 核心 JS 库（API 门面）**；所谓"单线程"只指 **JS 执行只有一个主线程**，后台还有线程池与 V8 自己的线程。

⬅️ [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/05-libuv引擎|05 libuv 引擎]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/00-第1章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/07-Node.js与现代JavaScript|07 Node.js 与现代 JavaScript]] ➡️

---

## 🎯 把零件拼成一台完整的 Node

前面几篇拆开了各个零件：解复用器、Reactor、libuv。现在照原书给出的"配方"把它们装回去——除了 libuv，还需要三样东西：

| 零件           | 是什么                               | 负责什么                   | 书里的说法                               |
| :----------- | :-------------------------------- | :--------------------- | :---------------------------------- |
| **V8**       | Google 为 Chrome 开发的 JS 引擎         | 解析、编译、执行 JS，管理内存与 GC   | "Node 快而高效的原因之一"                    |
| **libuv**    | C 写的跨平台异步 I/O 库                   | 事件循环、非阻塞 I/O、线程池       | "Node 最重要的底层组件"                     |
| **Bindings** | C++ 胶水层                           | 把 libuv 等底层能力包装、暴露给 JS | "wrapping and exposing libuv to JS" |
| **核心 JS 库**  | `node:fs`、`node:net`、`node:http`… | 提供高层 API、处理参数与错误       | "high-level Node.js API"            |
| **你的代码**     | 应用 / 第三方包                         | 业务逻辑                   | —                                   |

![[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/img/图1-4-Node.js内部组件.webp|440]]

*图 1.4　Node.js 内部组件（原书 Figure 1.4）：应用 → 核心 JS 库 → Bindings → libuv / V8 / 操作系统*

> [!abstract] 读图要点
> 一次 `fs.readFile()` 穿越的层次是：**你的 JS → `node:fs`（核心库）→ C++ Binding → libuv → 线程池 / 内核**。每一层只对下一层负责，所以 JS 里看不到 `epoll`、`uv_fs_t` 这些东西，而 libuv 也不认识 Promise 和回调——中间由 bindings 和核心库翻译。

## 🧵 "单线程"到底单在哪

这是新手最容易误解的一点。准确说法是：

| 线程              | 属于谁        | 干什么                                               | 数量           |
| :-------------- | :--------- | :------------------------------------------------ | :----------- |
| **主线程（事件循环线程）** | Node 进程    | 执行你的 JS、运行 libuv 事件循环                             | 1            |
| **线程池工作线程**     | libuv      | `fs`、`dns.lookup`、`crypto.pbkdf2`、`zlib` 等阻塞/计算任务 | 默认 4，可配      |
| V8 后台线程         | V8         | JIT 编译、GC 标记/清扫等                                  | 内部决定，不暴露给 JS |
| 平台线程            | libuv / OS | 信号处理等杂活                                           | 内部决定         |

```js
// threads.mjs —— 用“同步阻塞”做反证：主线程只有一个，堵了它就全停
import { pbkdf2Sync } from 'node:crypto'

process.stdout.write(`主线程 PID=${process.pid}\n`)

// 假如 Node 真能同时跑多段 JS，这里两段同步计算应该“同时”结束
const t = performance.now()
pbkdf2Sync('a', 'b', 100_000, 64, 'sha512')
pbkdf2Sync('a', 'b', 100_000, 64, 'sha512')
console.log(`两段同步计算串行耗时 ${(performance.now() - t).toFixed(0)} ms`)
console.log('如果它们在两个线程并行，耗时应该接近一半——并没有')
```

> 第 11 章会看到解法：想让多段 JS **真正并行**，要么开 worker threads，要么用 `cluster` / 子进程把负载摊到多个进程。

## 🔄 事件循环：一轮到底走哪些阶段

原书第 1 章只做概念级描述（提交请求 → 事件入队 → 分发回调）。官网 Learn 文档给出了更细的六阶段模型，写异步代码时的"执行顺序题"全靠它：

```mermaid
flowchart TB
    S["启动：执行主模块代码<br/>（随后进入事件循环）"] --> T
    T["1 · timers<br/>到期的 setTimeout / setInterval"] --> P["2 · pending callbacks<br/>上一轮推迟的系统回调（如部分 TCP 错误）"]
    P --> I["3 · idle, prepare<br/>仅内部使用"]
    I --> POLL["4 · poll<br/>取新 I/O 事件、执行 I/O 回调<br/>队列空时在此阻塞等待"]
    POLL --> C["5 · check<br/>setImmediate 回调"]
    C --> CL["6 · close callbacks<br/>如 socket.on('close')"]
    CL -->|还有活跃句柄 / 请求| T
    CL -->|没有待处理任务| EXIT["进程退出"]
```

> [!note] 两个不在图里的队列（每轮操作之后立即清空）
> - **`process.nextTick` 队列**：不属于事件循环任何阶段，当前操作一结束就清空——优先级最高。
> - **微任务队列（`Promise.then`、`queueMicrotask`）**：紧随 nextTick 队列之后清空。
>
> 顺序记忆：**同步代码 → nextTick → Promise 微任务 → 下一阶段**。

## 💻 代码验证：回调到底谁先谁后

### 实验 1：一个文件看全顺序

```js
// order-1.mjs
console.log('1 · 同步代码')

setTimeout(() => console.log('2 · setTimeout 0'), 0)
setImmediate(() => console.log('3 · setImmediate'))

process.nextTick(() => console.log('4 · process.nextTick'))
queueMicrotask(() => console.log('5 · queueMicrotask'))
Promise.resolve().then(() => console.log('6 · Promise.then'))

console.log('7 · 同步代码结束')
```

```text
$ node order-1.mjs
1 · 同步代码
7 · 同步代码结束
4 · process.nextTick
5 · queueMicrotask
6 · Promise.then
2 · setTimeout 0        ← 主模块里 2 和 3 的顺序不保证，换台机器可能反过来
3 · setImmediate
```

### 实验 2：在 I/O 回调里，immediate 一定先于 timeout

```js
// order-2.mjs
import { readFile } from 'node:fs'

readFile(import.meta.filename, () => {
  // 回调运行在 poll 阶段
  setTimeout(() => console.log('setTimeout 0'), 0)
  setImmediate(() => console.log('setImmediate'))
})
```

```text
$ node order-2.mjs
setImmediate
setTimeout 0
```

> **为什么**：I/O 回调在 **poll** 阶段执行，poll 一结束马上进 **check** 阶段跑 `setImmediate`；而 `setTimeout(…, 0)` 要等循环绕回 **timers** 阶段，自然排在后面。主模块里两者都在事件循环外调度，先后取决于进入循环时定时器阈值是否已到，所以顺序不确定。

### 实验 3：递归 nextTick 会饿死 I/O

```js
// starve.mjs —— 反面教材：仅展示思路，切勿直接运行
function loop() {
  process.nextTick(loop)       // 每一轮 nextTick 队列都被重新填满
}
// loop()  // 取消注释后：下面这个定时器将永远得不到执行

setTimeout(() => console.log('timers 阶段永远轮到不到我'), 0)
```

> 递归 `process.nextTick` 不会触发"调用栈溢出"，因为每轮回调之间调用栈都会清空；它饿死的是事件循环的推进——**不报错、不崩溃，但服务彻底没响应**。

官网的实践建议恰好相反：**优先用 `setImmediate`**，它"在当前操作完成后、事件循环继续之前"的可预期性更差，但语义更容易推理——虽然名字里带 "immediate"，实际 `process.nextTick` 比它更"急"。

```js
// 递归 setImmediate 不会饿死事件循环：每轮之间都会经过 poll，给 I/O 和 timers 机会
function tick() { setImmediate(tick) }   // 会让 CPU 一直忙，但不会独占一轮无限递归
```

> [!warning] 边界、坑与反模式
> 1. **在热路径上递归 `process.nextTick`**：I/O 永远轮不到，服务表现为"没崩溃但完全没响应"。
> 2. **把 `setTimeout(fn, 0)` 当成"立刻执行"**：它只是一个最早延迟阈值，实际要等到 timers 阶段且回调顺序受前序同步耗时影响。
> 3. **在构造函数里同步触发事件**：调用方还没机会 `on` 监听就触发了。惯用法是 `process.nextTick(() => this.emit('ready'))`，把通知推到当前操作结束之后（第 3 章详述）。
> 4. **在事件循环里做同步重活**：事件循环是共享的，任何超过几十毫秒的同步操作都在制造尾延迟。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | 事件循环结构 | 第 1 章仅描述"阻塞等事件 → 分发回调 → 再阻塞" | 官网 Learn《事件循环》给出六阶段顺序：timers → pending callbacks → idle/prepare → poll → check → close callbacks | 书为简化（官网更细） |
> | `process.nextTick` | 第 1 章未展开 | 官网明确：`nextTick` **不属于事件循环任何阶段**，`nextTickQueue` 在当前操作完成后清空；递归调用可饿死 I/O | 官网补充 |
> | `setImmediate` vs `setTimeout` | 第 1 章未涉及 | I/O 循环内 `setImmediate` 必先于 `setTimeout(0)`；主模块内顺序不定；官方建议优先 `setImmediate` | 官网补充 |
> | timers 的位置 | — | 官网注记：自 libuv 1.45.0（Node.js 20）起，每轮迭代中 timers 在 poll 之后运行（进入循环前仍会跑一次） | 官网新增细节 |
>
> 官方出处：[The Node.js Event Loop](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick) ｜ [process.nextTick()](https://nodejs.org/api/process.html#processnexttickcallback-args) ｜ [setImmediate()](https://nodejs.org/api/timers.html#setimmediatecallback-args) ｜ [queueMicrotask()](https://nodejs.org/api/globals.html#queuemicrotaskcallback)

**🧠 自测（3 题）**

1. 组成 Node 的"完整配方"里，除了 libuv 还有哪三样？各管什么？
2. `setTimeout(fn, 0)`、`setImmediate`、`Promise.then`、`process.nextTick` 的先后怎么判断？
3. Node 是单线程的，为什么 `fs.readFile` 没堵住我的代码？

> [!quote]- 参考答案（点击展开）
> 1. V8 执行 JS 并管理内存；C++ Bindings 把 libuv 等底层能力包装暴露给 JS；核心 JS 库（`node:fs`、`node:http`…）实现高层 API。libuv 负责事件循环、I/O 与线程池。
> 2. 同步代码最先；随后是 nextTick 队列、再是 Promise 微任务；`setImmediate` 在 check 阶段、`setTimeout` 在 timers 阶段。放在 I/O 回调里时 check 紧接 poll，所以 `setImmediate` 先于 `setTimeout`；在主模块中两者顺序不确定。
> 3. "单线程"指 JS 执行与事件循环在主线程；文件操作被 libuv 交给线程池（默认 4 线程）执行，完成后结果回到事件循环排队，由回调在 poll 阶段处理。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/04-Reactor模式|04 Reactor 模式]]、[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/05-libuv引擎|05 libuv 引擎]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/02-阻塞IO与非阻塞IO|02 阻塞 I/O 与非阻塞 I/O]] ｜ **延伸**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/07-Node.js与现代JavaScript|07 现代 JavaScript]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/05-libuv引擎|05 libuv 引擎]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/00-第1章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/07-Node.js与现代JavaScript|07 Node.js 与现代 JavaScript]] ➡️

