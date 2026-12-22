---
title: 05 Command 与 Task 模式
tags: [Node.js, 读书总结, 设计模式, Command]
book: Node.js Design Patterns 4e
chapter: 9
section: 05
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 05 · Command 命令模式与 Task 模式

> [!quote] 一句话核心
> **Command** 把"一次请求"封装成对象：参数、接收者、执行逻辑都在里面，于是请求可以被**排队、记录、撤销、远程发送**。Node 里它的常见变体是 **Task 模式**：任务是一个对象（带 `run`、进度事件、可取消），而调度方式无关紧要。

⬅️ [[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/04-异步迭代器与流|04 异步迭代器与流]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/00-第9章导读|本章导读]] ｜ 下一章 [[书籍阅读/NodeJs Design Patterns/第10章 测试/00-第10章导读|第10章 测试]] ➡️

---

## 🧱 结构

![[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/img/图9-6-Command模式组成.webp|420]]

*图 9.6　Command：Invoker 触发命令对象，Command 持有 Receiver 并封装 execute 逻辑；Client 负责创建并配置（原书 Figure 9.6）*

```js
// 命令对象：把"做什么 + 参数 + 接收者"打包，支持 execute/undo
class TransferCommand {
  constructor(account, amount) { this.account = account; this.amount = amount; this.done = false }
  execute() {
    if (this.done) return
    this.account.withdraw(this.amount)     // 真正的业务细节藏在接收者里
    this.done = true
  }
  undo() {
    if (!this.done) return
    this.account.deposit(this.amount)
    this.done = false
  }
}

const queue = [new TransferCommand(acc, 10), new TransferCommand(acc, 5)]
queue.forEach((c) => c.execute())
queue.reverse().forEach((c) => c.undo())      // 逆序撤销
```

## 🧩 Node 的变体：Task 模式

```js
import { EventEmitter } from 'node:events'

// 书中示例：把"任务"做成对象，可被任何调度器（队列/worker/cluster）执行
class Task extends EventEmitter {
  constructor(name, run) { super(); this.name = name; this.run = run }
  execute(payload) {
    this.emit('start', payload)
    setImmediate(async () => {
      try {
        const result = await this.run(payload)
        this.emit('done', result)
      } catch (err) {
        this.emit('error', err)
      }
    })
  }
}

const resize = new Task('resize', async ({ url, w }) => { /* ... */ return { url, w } })
resize.on('done', (r) => console.log('完成', r))
resize.on('error', (e) => console.error(e))
resize.execute({ url: 'a.jpg', w: 800 })
```

| 需求 | 为什么用 Task/Command |
| :--- | :--- |
| 任务排队与重试 | 请求变成数据，可以进队列、存库、重新投递 |
| 进度与状态可见 | 对象能携带状态、发事件（EventEmitter） |
| 跨进程/跨机器 | 命令可序列化后通过消息队列/MQ 发送（见 [[书籍阅读/NodeJs Design Patterns/第13章 消息与集成模式/04-可靠投递与任务管道\|04 可靠投递与 AMQP 管道]]） |
| 撤销/审计 | Command 保留参数与执行记录，`undo()` 天然逆序 |

```js
// 可取消的 Task：加一个 AbortSignal，符合"命令是可管理对象"的思想
class CancellableTask extends EventEmitter {
  #ac = new AbortController()
  constructor(name, run) {
    super(); this.name = name; this.run = run
  }
  execute(payload) {
    const p = this.run(payload, this.#ac.signal)
    p.then((r) => this.emit('done', r), (e) => this.emit('error', e))
    return p
  }
  cancel(reason) { this.#ac.abort(reason) }
}
```

> [!warning] 注意边界
> - **任务对象不要持有大载荷**：排队对象里应存引用（URL/ID）而非整个 Buffer。
> - **`event` 与 `Promise` 别混用成两套错误通道**：选一套为主，或像 `execute()` 这样既返回 Promise 又发事件时，明确 `error` 事件的一致性（避免 unhandledRejection）。
> - **Command 的反模式**：为了"支持 undo"把所有业务都做成 Command 对象；只有需要排队/撤销/审计/远程化时才值得。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | Task 模式性质 | 基于 EventEmitter 的实现模式 | 官网无对应概念；`eventemitter` 为核心模块 | 非 Node 核心概念 |
> | 取消信号 | 书中第 11 章详述 AbortController | 官网 `AbortController`/`AbortSignal` 为标准 API | 一致 |
>
> 官方出处：[EventEmitter](https://nodejs.org/api/events.html#class-eventemitter) ｜ [AbortController](https://nodejs.org/api/globals.html#class-abortcontroller)

> [!quote]- 🧠 自测
> **Q1：** Command 模式与直接调用函数相比的核心收益？
> **A1：** 请求被物化为对象，可延迟、排队、记录、撤销、序列化发送，且调用发起者与执行细节解耦。
>
> **Q2：** Node 里 Task 模式最常配合什么使用？为什么？
> **A2：** 与 EventEmitter 或消息队列配合：任务需要报告进度/结果/错误，并可能被调度到别的进程。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/03-迭代器协议与生成器|04 迭代器协议与生成器]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第4章 回调异步控制流/03-限流并发|03 限流并发]]、[[书籍阅读/NodeJs Design Patterns/第11章 高级配方/03-取消异步操作|03 取消异步操作]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/04-异步迭代器与流|04 异步迭代器与流]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/00-第9章导读|本章导读]] ｜ 下一章 [[书籍阅读/NodeJs Design Patterns/第10章 测试/00-第10章导读|第10章 测试]] ➡️
