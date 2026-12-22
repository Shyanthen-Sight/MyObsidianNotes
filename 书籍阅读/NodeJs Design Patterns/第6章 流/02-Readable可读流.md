---
title: 02 Readable 可读流
tags: [Node.js, 读书总结, 流, Readable]
book: Node.js Design Patterns 4e
chapter: 6
section: 02
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 02 · Readable 可读流

> [!quote] 一句话核心
> Readable 是**生产者**：实现 `_read(size)`，用 `this.push(chunk)` 往外送数据，`push(null)` 表示结束。消费它有两种姿势：**推模式**（`data` 事件）与**拉模式**（`read()` / `for await`）。

⬅️ [[书籍阅读/NodeJs Design Patterns/第6章 流/01-缓冲vs流与流的类型|01 缓冲 vs 流]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第6章 流/00-第6章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第6章 流/03-Writable与背压机制|03 Writable 与背压机制]] ➡️

---

## ⚙️ 两种消费模式与事件

```js
import { createReadStream } from 'node:fs'

// ① 流动模式（flowing）：监听 data，数据有多少来多少
const rs = createReadStream('file.txt', { encoding: 'utf8', highWaterMark: 64 * 1024 })
rs.on('data', (chunk) => console.log('块大小', chunk.length))
rs.on('end', () => console.log('读完'))
rs.on('error', (err) => console.error(err))

// ② 暂停模式（paused）：手动 read()，自己控制节奏
const rs2 = createReadStream('file.txt')
let chunk
while ((chunk = rs2.read()) !== null) {    // 没数据返回 null；有数据就取
  process.stdout.write(chunk)
}
rs2.on('end', () => console.log('end'))
```

| 事件 / 方法 | 触发时机 | 备注 |
| :--- | :--- | :--- |
| `data` | 有数据可读 | 监听它会把流切到流动模式 |
| `readable` | 缓冲里有数据/到末尾 | 配合 `read()` 使用 |
| `end` | 数据全部送出 | 不会自动销毁资源，`pipe`/`for await` 会处理 |
| `close` | 底层资源关闭 | 与 `end` 不同：中途 `destroy()` 也会 `close` |
| `pause()` / `resume()` | 切回暂停 / 恢复流动 | 不要和 `read()` 混用 |
| `pipe(dest)` | 连接到可写流 | 自动处理背压（见下一篇） |
| `for await (const c of rs)` | 异步迭代 | 拉模式 + 自动错误与销毁，现代首选 |

```js
// ③ 异步迭代：最推荐的消费方式
for await (const chunk of createReadStream('file.txt')) {
  console.log(chunk.length)
}
```

## 💻 自己实现一个 Readable

```js
import { Readable } from 'node:stream'

class Countdown extends Readable {
  constructor(n) { super({ objectMode: false }); this.n = n }
  _read() {                                  // 消费者要数据时被调用（可多次）
    if (this.n < 0) return this.push(null)   // 结束信号
    this.push(`${this.n}\n`)
    this.n--
  }
}

for await (const c of new Countdown(3)) process.stdout.write(c)   // 3 2 1 0
```

```js
// 从数组/可迭代对象快速造流（惰性：迭代时按需取值）
const arr = Readable.from(['a', 'b', 'c'])
const obj = Readable.from([{ id: 1 }, { id: 2 }], { objectMode: true })
// 从异步生成器造流：天然支持背压
const asyncStream = Readable.from(async function* () {
  for (let i = 0; i < 3; i++) yield `row${i}\n`
}())
```

> [!warning] 实现 Readable 的四条纪律
> 1. **`_read()` 里不要直接 `await` 阻塞很久**：它是被拉时调用的，每次 `push` 失败（返回 `false`）就该停下来等下次 `_read`。
> 2. **末尾必须 `push(null)`**，否则消费者永远等不到 `end`。
> 3. **错误用 `this.destroy(err)` 抛出**，别 `throw`；`destroy` 会把 `error` 事件发出去并关闭流。
> 4. **`push` 的数据类型要一致**：字节流用 Buffer/string，对象流要 `objectMode: true`；混着推会报 `ERR_INVALID_ARG_TYPE`。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | `data` 事件切换流动模式 | 监听 data 后进入 flowing | 官网 Stream 文档：调用 `on('data')` 会把流切换到 flowing 模式 | 一致 |
> | `for await` 消费可读流 | 可使用 | 官网：Readable 实现异步可迭代协议，迭代会处理背压与销毁 | 一致 |
> | `Readable.from` | 可从可迭代/异步可迭代构造 | 官网 API 文档一致（Streams Promises API 还有 `Readable.fromWeb` 等） | 一致 |
>
> 官方出处：[Readable](https://nodejs.org/api/stream.html#class-streamreadable) ｜ [Streams Promises API](https://nodejs.org/api/stream.html#streams-promises-api)

> [!quote]- 🧠 自测
> **Q1：** 监听 `data` 与用 `read()` 有什么本质区别？
> **A1：** 前者是推模式，流主动把数据给你、你只能用 `pause/resume` 缓一缓；后者是拉模式，你不 `read()` 就不给，天然背压。
>
> **Q2：** 为什么推荐 `for await` 消费流？
> **A2：** 代码是拉模式、可自然背压、自动处理错误和 `destroy`，且能直接用 `for` 循环的 `break` 提前退出。
>
> **Q3：** 自定义 Readable 什么时候要 `objectMode: true`？
> **A3：** 需要 push 任意对象（而不只是字符串/Buffer）时必须开启，否则只接受 string/Buffer/Uint8Array。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第6章 流/01-缓冲vs流与流的类型|01 缓冲 vs 流]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第6章 流/03-Writable与背压机制|03 Writable 与背压机制]]、[[书籍阅读/NodeJs Design Patterns/第6章 流/05-流上的并发控制|05 流上的并发控制]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第6章 流/01-缓冲vs流与流的类型|01 缓冲 vs 流]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第6章 流/00-第6章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第6章 流/03-Writable与背压机制|03 Writable 与背压机制]] ➡️
