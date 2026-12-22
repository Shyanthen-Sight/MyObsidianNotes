---
title: 03 EventEmitter 基础与错误传播
tags: [Node.js, 读书总结, EventEmitter, 观察者模式]
book: Node.js Design Patterns 4e
chapter: 3
section: 03
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 03 · EventEmitter 基础与错误传播

> [!quote] 一句话核心
> EventEmitter 是 **Observer 模式的 Node 实现**：对象是一个"事件中心"，别人 `on('evt', fn)` 订阅，它 `emit('evt', data)` 通知。它把"结果出来时通知我"从一对一回调，升级成**一对多、可多次、可追加订阅者**。

⬅️ [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/02-Node回调约定|02 Node.js 回调约定]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/00-第3章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/04-EventEmitter进阶|04 EventEmitter 进阶]] ➡️

---

## ⚙️ 基本用法

```js
import { EventEmitter } from 'node:events'

const download = new EventEmitter()

download.on('progress', (pct) => console.log(`已下载 ${pct}%`))   // 可多个监听器
download.once('done', (file) => console.log('完成，写入', file))  // 只触发一次

download.emit('progress', 50)          // 同步调用每个监听器
download.emit('progress', 100)
download.emit('done', '/tmp/a.zip')
download.emit('done', '/tmp/b.zip')     // once 的监听器已经移除，不再触发
```

![[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/img/图3-2-EventEmitter派发事件.webp|540]]

*图 3.2　EventEmitter 把事件依次派发给登记的监听器；监听器之间互不知晓，彼此独立（原书 Figure 3.2）*

| 方法 | 作用 | 备注 |
| :--- | :--- | :--- |
| `on(event, fn)` / `addListener` | 订阅 | 同一函数可被重复注册 |
| `once(event, fn)` | 只触发一次 | 触发前自动移除 |
| `off(event, fn)` / `removeListener` | 取消订阅 | 必须传同一个函数引用 |
| `emit(event, ...args)` | 派发 | **同步**依次执行监听器，返回是否有人监听 |
| `removeAllListeners([event])` | 清空 | 常用于销毁阶段 |
| `setMaxListeners(n)` | 改单个实例的阈值 | 默认 10，仅告警不阻止 |

## 💻 error 事件：不监听就直接崩

```js
// ❌ 没有 error 监听器时 emit('error', err) 会抛出异常
const job = new EventEmitter()
job.emit('error', new Error('磁盘满了'))     // 抛到顶层 → uncaughtException → 进程退出

// ✅ 监听它，错误就从"事件"变成"数据"
job.on('error', (err) => console.error('任务失败:', err.message))
job.emit('error', new Error('磁盘满了'))     // 正常打印，不崩
```

**为什么这样设计**：`emit` 的返回值无法告诉订阅者"出错了"，所以 Node 把 `error` 当成"无人处理即为致命"的保留事件。写库时要注意：

```js
// ✅ 事件监听器里抛的错必须自己兜住，否则中断后面所有监听器
job.on('progress', (pct) => {
  try {
    render(pct)
  } catch (e) {
    job.emit('error', e)      // 转成 error 事件交给上层
  }
})
```

## 🧩 让普通对象变成事件发射器：两种做法

```js
// ① 继承 EventEmitter（书中传统写法）
import { EventEmitter } from 'node:events'
class Task extends EventEmitter {
  start() {
    setImmediate(() => {
      this.emit('start')
      setTimeout(() => this.emit('done', { ok: true }), 50)
    })
  }
}

// ② 组合：内部持有一个 EventEmitter，只暴露需要的事件接口（更推荐）
class Task2 {
  #bus = new EventEmitter()
  on(evt, fn) { this.#bus.on(evt, fn); return this }
  async run() {
    this.#bus.emit('start')
    await new Promise((r) => setTimeout(r, 50))
    this.#bus.emit('done', { ok: true })
  }
}
```

`util.inherits(Task, EventEmitter)` 这种原型继承写法在书里也提到，但现代代码更推荐 `class extends` 或组合；两者都别把整个 `EventEmitter` 接口无脑暴露给调用方——按"小接口"哲学，只暴露需要的那几个方法更安全（见 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/01-Node.js设计哲学|01 Node.js 设计哲学]]）。

## ⚠️ 边界与坑

> [!warning] 一定要知道的四点
> 1. **`emit` 是同步的**：监听器由谁触发、在哪个调用栈里执行，取决于 `emit` 被调用的位置；异步事件请用 `setImmediate`/`process.nextTick` 包一层（见 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/04-EventEmitter进阶|04 EventEmitter 进阶]]）。
> 2. **`emit` 不会捕获监听器抛的异常**：一个监听器抛错，后面的监听器不会再执行，异常直接向 `emit` 的调用者冒。
> 3. **`off` 要对同一个函数引用**：`emitter.off('x', () => {})` 解绑不了匿名函数。
> 4. **`error` 事件被吞掉的写法很危险**：写了 `emitter.on('error', () => {})` 等于把致命错误变成静默失败，至少要打日志。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | 未监听 `error` 事件的行为 | 抛出错误并导致进程中止（非 `try/catch` 可捕获） | 官网 events 文档一致；并建议用 `events.captureRejections` / `errorMonitor` 辅助 | 一致 |
> | `emit` 的执行方式 | 按注册顺序同步调用 | 官网 events 文档：监听器按顺序同步调用 | 一致 |
> | `util.inherits` | 传统继承写法 | 官网 `util.inherits` 仍存在但标注不建议在新代码中使用（class 语法优先） | 书略旧 |
>
> 官方出处：[EventEmitter](https://nodejs.org/api/events.html#class-eventemitter) ｜ [Error events](https://nodejs.org/api/events.html#error-events)

> [!quote]- 🧠 自测
> **Q1：** 为什么 `emit('error', err)` 没监听会崩，而其他事件不会？
> **A1：** 因为 `error` 被特殊约定为"未处理即致命"，`emit` 在找不到监听器时直接抛出该错误。
>
> **Q2：** 让类的实例可被监听，继承与组合如何取舍？
> **A2：** 继承写法少代码，但会暴露整套 EventEmitter API；组合可只暴露必需方法，边界更小、更好替换。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/01-回调模式与CPS及Zalgo|01 回调模式、CPS 与 Zalgo]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/04-EventEmitter进阶|04 EventEmitter 进阶]] ｜ **跨书**：[[书籍阅读/Understanding JavaScript Promise/第1章 Promise基础/01-Promise基础|Promise 基础]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/02-Node回调约定|02 Node.js 回调约定]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/00-第3章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/04-EventEmitter进阶|04 EventEmitter 进阶]] ➡️
