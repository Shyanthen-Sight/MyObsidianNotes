---
title: 04 Reactor 模式
tags: [Node.js, 读书总结, 设计模式, 事件驱动]
book: Node.js Design Patterns 4e
chapter: 1
section: 04
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
handwriting-page-id: 49a7fbcf-a309-417d-98de-500430b7fa3c
---

# 04 · Reactor 模式

> [!quote] 一句话核心
> Reactor 把"等 I/O"和"处理 I/O"拆成两件事：**解复用器负责阻塞等事件，事件循环负责把就绪事件派发给事先登记的回调（handler）**——Node 的心跳就是这一圈一圈的"等 → 分发 → 执行 → 再等"。

⬅️ [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/03-事件多路复用|03 事件解复用]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/00-第1章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/05-libuv引擎|05 libuv 引擎]] ➡️

---

## 🎯 解决什么问题

解复用器解决了"谁来等"，但还差一层组织：**应用怎么告诉系统"这个 I/O 完成后该干什么"？** Reactor 的答案是——为每个 I/O 操作配一个 **handler**；在 Node 里，handler 就是**回调函数**。

## 🖼️ 先看图：Reactor 的四个角色

![[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/img/图1-3-Reactor模式.webp|560]]

*图 1.3　Reactor 模式的组成：Application 提交请求并登记 Handler，Demultiplexer 产出事件进入 Event Queue，Event Loop 逐个取出并调用 Handler（原书 Figure 1.3，已放大重绘版见下方 Mermaid）*

```mermaid
flowchart LR
    APP["① Application<br/>发起 I/O 请求 + 注册 handler"]
    DM["② Event Demultiplexer<br/>监听资源，阻塞等事件"]
    Q["③ Event Queue<br/>就绪事件队列"]
    LOOP["④ Event Loop<br/>逐个取出事件"]
    H["⑤ Handler（回调）<br/>应用逻辑"]

    APP -->|"请求（非阻塞，立即返回）"| DM
    DM -->|"一批事件"| Q
    Q -->|"出队"| LOOP
    LOOP -->|"调用"| H
    H -->|"执行完归还控制权 / 可再发新请求"| LOOP
```

| 角色 | 职责 | 在 Node 里的对应物 |
| :--- | :--- | :--- |
| Event Demultiplexer | 监听一批资源，事件就绪时返回 | libuv 封装的 `epoll` / `kqueue` / IOCP |
| Event Queue | 存放待处理事件 | 各阶段队列、事件循环内部队列 |
| Event Loop | 循环取事件、调用回调 | libuv 的 loop（主线程执行） |
| Request | 一次异步 I/O 请求 | `fs.readFile()`、`socket.write()` 等调用 |
| Handler | 完成后的处理逻辑 | 你传的回调函数 `(err, data) => {}` |

## ⚙️ 五步流程（背下来）

1. **申请**：应用向 Event Demultiplexer 提交 I/O 请求，同时指定 handler。提交是**非阻塞**的，立刻把控制权还给应用。
2. **产事件**：一批 I/O 完成时，Demultiplexer 把对应事件推入 Event Queue。
3. **取事件**：Event Loop 迭代 Event Queue 中的每一项。
4. **调回调**：对每个事件，调用与它关联的 handler。
5. **归还**：handler 执行完把控制权交还 Event Loop（5a）；执行期间也可以发起新的异步操作（5b），产生的新请求回到第 1 步。
6. **再阻塞**：队列清空后，Event Loop 再次阻塞在 Demultiplexer 上，等待下一批事件——这就是"事件循环"。

> [!quote] 原书定义
> Reactor 模式通过**阻塞等待一组被观察资源上的新事件，然后把每个事件分发给关联的 handler 做出反应**，来处理 I/O。

## 💻 手写一个迷你 Reactor

光看图容易觉得抽象，用 60 行纯 JS 把四个角色摆出来——它不做真实 I/O，只模拟"提交请求 → 阻塞等事件 → 分发回调"的骨架：

```js
// mini-reactor.mjs —— 用纯 JS 模拟 Reactor 的角色与数据流
class EventDemultiplexer {
  constructor() { this.watchList = new Map() } // resource -> { op, handler }
  add(resource, op, handler) { this.watchList.set(resource, { op, handler }) }
  remove(resource) { this.watchList.delete(resource) }

  // 真实实现阻塞在 epoll_wait；这里用 setTimeout 模拟“内核在资源就绪时叫醒我”
  watch() {
    return new Promise(resolve => {
      setTimeout(() => {
        const events = [...this.watchList.keys()].map(resource => ({ resource }))
        resolve(events)
      }, 20)
    })
  }
}

class Reactor {
  constructor() {
    this.demux = new EventDemultiplexer()
    this.queue = []            // Event Queue
    this.running = false
  }

  // ① 提交请求 + 登记 handler：不阻塞，立即返回
  watch(resource, op, handler) { this.demux.add(resource, op, handler) }

  async run() {
    this.running = true
    while (this.running && this.demux.watchList.size > 0) {
      const events = await this.demux.watch()      // ② 阻塞等事件
      for (const e of events) {                    // ③ 事件入队
        const meta = this.demux.watchList.get(e.resource)
        this.queue.push({ ...e, ...meta })
      }
      while (this.queue.length > 0) {              // ④ 逐个调用 handler
        const { resource, handler } = this.queue.shift()
        handler(resource)                          // ⑤ 执行完才回到循环
      }
    }
  }
  stop() { this.running = false }
}
```

```js
// 使用这个迷你 Reactor
const reactor = new Reactor()
const fakeSocket = { name: 'socketA', buffer: 'hello' }

reactor.watch(fakeSocket, 'READ', socket => {
  console.log(`handler 收到 ${socket.name}:`, socket.buffer)
  reactor.stop() // 真实场景由 server.close() 或“无活跃句柄”触发退出
})

reactor.run() // 注意：run 内部遇到 await 就返回了，主流程不会被卡住
console.log('submit 之后这行立刻执行——请求提交是非阻塞的')
```

```text
$ node mini-reactor.mjs
submit 之后这行立刻执行——请求提交是非阻塞的
handler 收到 socketA: hello
```

## 🧩 映射回 Node.js

在 Node 里，你每天都在写 Reactor 的"第 ① 步"，只是没意识到：

```js
import { readFile } from 'node:fs'

// ① 提交请求 readFile + 第一个参数之后的位置就是 handler
readFile('./config.json', (err, data) => {
  if (err) { console.error('读取失败:', err.code); return }
  console.log('配置长度:', data.length)
})
console.log('这行先执行：请求已提交，结果还没回来')
```

| 你在代码里写的 | Reactor 里的角色 |
| :--- | :--- |
| `readFile(path, cb)` | 提交一个 Request，登记 Handler = `cb` |
| `cb(err, data)` 被调用 | Event Loop 分发事件 |
| `cb` 里又调用 `readFile` | 5b：handler 执行期间提交新请求 |
| `server.listen(3000)` | 一个长期活跃的请求（监听 socket） |
| `server.close()` | 撤销该活跃句柄 |

### 进程什么时候退出？

> [!quote] 原书规则
> Node 应用在事件循环判定**没有待处理的操作或事件**时退出——具体说，就是事件解复用器里**不再有活跃的句柄（handles）或请求（requests）**：没有定时器、没有打开的 socket、没有进行中的文件操作。反过来，一个监听中的 HTTP 服务器就是活跃句柄，只要它还在 listen，进程就不会退出。

```js
// unref.mjs —— 句柄的“保活”能力可以手动关掉
const timer = setTimeout(() => console.log('60 秒后才会打印'), 60_000)

// 默认：定时器是 ref 状态的活跃句柄，进程会为它保持存活
// 如果只想让它“顺带触发”，不想让它决定进程寿命：
timer.unref()

console.log('unref() 之后没有别的活跃句柄，进程立刻退出，上面那句永远不打印')
```

```text
$ node unref.mjs
unref() 之后没有别的活跃句柄，进程立刻退出，上面那句永远不打印
# 进程直接结束（exit code 0），不会等 60 秒
```

## 🆚 Reactor vs Proactor（别搞混）

两者都想并发管理多个 I/O，分工相反：

| 维度        | Reactor（Node 采用）                | Proactor                    |
| :-------- | :------------------------------ | :-------------------------- |
| 谁执行实际 I/O | **应用**在事件通知后自己 `read` / `write` | **内核 / 系统**完成读写，再通知应用"完成了"  |
| 通知内容      | "资源就绪，可以读了"                     | "数据已经读到你的缓冲区了"              |
| 控制权       | 应用控制何时、如何做 I/O                  | 应用只关心完成结果                   |
| 回调里拿到什么   | 事件（需要自己去读）                      | 已完成的结果数据                    |
| 代表        | Node.js、nginx、Redis（事件循环）       | Windows IOCP 原生、部分异步 I/O 框架 |

> [!note] Window 的 IOCP 是"完成端口"，天生偏 Proactor；Node 依然对外暴露的是 Reactor 风格的回调（`readFile(path, cb)` 里 cb 拿到的是读好的数据）。这正是 libuv 屏蔽平台差异的功劳，见 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/05-libuv引擎|05 libuv 引擎]]。

> [!warning] 边界、坑与反模式
> 1. **handler 不能长时间占着线程**：Reactor 的并发是协作式的，一个 handler 同步跑 2 秒，后面所有事件都得等 2 秒。
> 2. **回调里抛异常会打断循环**：同步回调里未捕获的异常会一路冒到进程顶层导致进程崩溃；应在回调内部 `try/catch`，或按 Node 的约定把错误交给错误处理中间件 / `uncaughtException` 兜底。
> 3. **误以为 `readFile` 回调里数据是"系统读好的"**：Node 是 Reactor 风格，handler 里拿到的结果其实是 libuv 在线程池里替你读完、再回调给你的。
> 4. **看 `process._getActiveHandles()` 判断泄漏**：下划线开头属内部接口，仅适合调试，生产代码别依赖。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | Reactor 模式本身 | 事件循环阻塞等事件、分发 handler | nodejs.org API 文档无"Reactor 模式"词条；官网 Learn 文档描述的是 libuv 事件循环的工作方式 | 非 Node 核心概念（设计模式），行为描述一致 |
> | 进程退出条件 | 无活跃句柄或请求时退出；监听 socket 保活 | 官网事件循环文档：每轮循环之后检查是否还有异步 I/O 或定时器等待，没有则干净退出 | 一致 |
> | `unref()` | 减少某句柄对进程存活的“绑定” | timers 文档：`timeout.unref()` 允许线程在没有其他活跃任务时退出；`ref()` 则相反 | 一致 |
> | Proactor | 仅作对比，不展开 | 属操作系统 / 架构概念，官网无对应条目 | 非 Node 核心 |
>
> 官方出处：[The Node.js Event Loop](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick) ｜ [timeout.unref()](https://nodejs.org/api/timers.html#timeoutunref) ｜ [Fs: readFile](https://nodejs.org/api/fs.html#fspromisesreadfilepath-options) ｜ [libuv 设计概览](https://docs.libuv.org/en/v1.x/design.html)

**🧠 自测（3 题）**

1. 用两句话把 Reactor 的五个角色串起来。
2. 为什么说"提交请求是非阻塞的，但整个循环最终会阻塞"？
3. Reactor 与 Proactor 最核心的区别是什么？Node 属于哪一种？

> [!quote]- 参考答案（点击展开）
> 1. 应用向 Event Demultiplexer 提交 I/O 请求并登记 Handler；Demultiplexer 在资源就绪时产事件放入 Event Queue；Event Loop 取出事件、调用对应 Handler，Handler 执行完把控制权交还循环，循环再去等下一批事件。
> 2. 提交请求时只做登记就立即返回；当所有已就绪事件处理完、队列空了，Event Loop 才阻塞在解复用器的等待调用上，直到有新事件。
> 3. 谁来做实际 I/O：Reactor 在"就绪"通知后由应用自己读写；Proactor 由系统完成读写后通知应用结果。Node 属于 Reactor（底层 IOCP 的差异被 libuv 屏蔽）。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/03-事件多路复用|03 事件解复用]]、[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/02-阻塞IO与非阻塞IO|02 阻塞 I/O 与非阻塞 I/O]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/05-libuv引擎|05 libuv 引擎]]、[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/06-Node.js运行机制|06 运行机制]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/03-事件多路复用|03 事件解复用]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/00-第1章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/05-libuv引擎|05 libuv 引擎]] ➡️

