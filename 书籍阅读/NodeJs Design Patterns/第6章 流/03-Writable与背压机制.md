---
title: 03 Writable 与背压机制
tags: [Node.js, 读书总结, 流, 背压]
book: Node.js Design Patterns 4e
chapter: 6
section: 03
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 03 · Writable 与背压机制

> [!quote] 一句话核心
> Writable 是**消费者**：实现 `_write(chunk, enc, cb)`，写完调用 `cb`。**背压**不是"少推点"，而是一套约定：`write()` 返回 `false` → 上游停下来等 `drain` → 下游消化完再通知。`pipe` 与 `pipeline` 就是把这套约定自动化的工具。

⬅️ [[书籍阅读/NodeJs Design Patterns/第6章 流/02-Readable可读流|02 Readable 可读流]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第6章 流/00-第6章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第6章 流/04-管道模式与流组合|04 管道模式与流组合]] ➡️

---

## ⚙️ 写入的生命周期

```js
import { Writable } from 'node:stream'

const out = new Writable({
  highWaterMark: 1024,                  // 缓冲上限 1KB
  write(chunk, encoding, cb) {           // 必须调用 cb 才会继续收下一块
    processChunkAsync(chunk, (err) => {
      if (err) return cb(err)
      cb(null)
    })
  },
  final(cb) {                            // 结束时的收尾（刷盘、写 footer）
    flush(() => cb())
  },
})

out.on('drain', () => console.log('缓冲排空，可以继续写了'))
out.on('error', (err) => console.error('写入出错', err))

// 写入：返回值就是背压信号
const ok = out.write('hello')
if (!ok) { /* 缓冲已满：等 drain 再写下一块 */ }
out.end('last chunk')
```

| 事件 / 方法 | 含义 |
| :--- | :--- |
| `write(chunk)` | 返回 `false` = 缓冲超过 `highWaterMark`，**请你暂停** |
| `drain` | 缓冲排空，可以继续写 |
| `cork()` / `uncork()` | 暂时攒批，`uncork` 时一次性写（`writev`） |
| `end([chunk])` | 结束写入；之后不能再 `write` |
| `finish` | 所有数据都交给底层后触发（`end` 的成功终态） |
| `destroy([err])` | 中止并释放资源；发 `error`、`close` |

## 🔁 背压的完整回路

```mermaid
flowchart LR
    R["上游 Readable"] -->|"pipe 自动调用 write()"| W["下游 Writable"]
    W -->|"返回 false"| BP["pipe 自动调用 r.pause()"]
    W -->|"缓冲清空 emit drain"| DR["pipe 自动调用 r.resume()"]
    W --> D["真正写入/发送<br/>_write 完成后 cb()"]
    D -.-> DR
```

```js
// pipe 替你写了这段"没人在乎的"胶水
function pipeManual(readable, writable) {
  readable.on('data', (chunk) => {
    if (!writable.write(chunk)) readable.pause()      // 1. 写不动就暂停上游
  })
  writable.on('drain', () => readable.resume())       // 2. 排空再恢复
  readable.on('end', () => writable.end())
  readable.on('error', (err) => writable.destroy(err))
}
```

```js
// ✅ 生产首选：pipeline，转发错误、自动销毁每个流、返回 Promise
import { pipeline } from 'node:stream/promises'
await pipeline(
  createReadStream('in.log'),
  createGzip(),
  createWriteStream('out.log.gz')
)
```

> [!warning] 背压的五个坑
> 1. **忽略 `write()` 返回值**：不停写 → 数据全堆在 Writable 缓冲里 → 内存爆。`fs.createWriteStream().write` 循环必须自己处理 `false`。
> 2. **自定义 `_write` 忘调 `cb`**：流永久卡住，既不 `drain` 也不 `finish`。
> 3. **`_write` 里同步抛错**：应写成 `cb(err)`，让错误走事件通道，否则行为不可控。
> 4. **`end` 之后还 `write`**：抛 `ERR_STREAM_WRITE_AFTER_END` 或触发 error。
> 5. **只 `pipe` 不监听 error**：`pipe` 不会自动销毁出错的流，也不转发错误；用 `pipeline` 或手动接 `error`。

## 🧩 写一个 Writable：进度日志流

```js
class Progress extends Writable {
  constructor(total, onProgress) { super(); this.total = 0; this.max = total; this.cb = onProgress }
  _write(chunk, _enc, done) {
    this.total += chunk.length
    this.cb?.(this.total / this.max)
    done()                               // 立刻完成
  }
  _final(done) { this.cb?.(1); done() }
}

await pipeline(createReadStream('big.bin'), new Progress(1e8, (p) => process.stdout.write(`\r${(p * 100).toFixed(1)}%`)))
```

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | `write()` 返回值含义 | `false` 表示缓冲达到 `highWaterMark` | 官网 `writable.write()`：返回 false 表示缓冲已满，应等 `drain` | 一致 |
> | `pipeline` 错误处理 | 出错会销毁所有流并转发错误 | 官网 `stream.pipeline()`：会转发错误、清理流、确保退出 | 一致 |
> | `pipe` 不转发错误 | 需要手动监听 | 官网 `readable.pipe()` 注意章节：不会自动关闭目标流/不转发错误 | 一致 |
>
> 官方出处：[Writable](https://nodejs.org/api/stream.html#class-streamwritable) ｜ [pipeline](https://nodejs.org/api/stream.html#streampipelinesource-transforms-destination-callback)

> [!quote]- 🧠 自测
> **Q1：** `write()` 返回 `false` 是否意味着数据丢了？
> **A1：** 没有丢，只是缓冲超过水位线；数据仍在内部队列里，等 `drain` 后再继续写。
>
> **Q2：** `end`、`finish`、`close` 三个事件的顺序和含义？
> **A2：** 调用 `end()` 结束写入 → 数据全部写完触发 `finish` → 资源关闭触发 `close`（被 `destroy` 时可能跳过 `finish` 直接 `close`）。
>
> **Q3：** 为什么生产代码里 `pipeline` 比 `pipe` 更安全？
> **A3：** 任一环节出错或提前结束时，`pipeline` 会销毁所有流并传播错误，返回的 Promise 能直接 catch；`pipe` 不会。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第6章 流/02-Readable可读流|02 Readable 可读流]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第6章 流/04-管道模式与流组合|04 管道模式与流组合]]、[[书籍阅读/NodeJs Design Patterns/第6章 流/05-流上的并发控制|05 流上的并发控制]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第6章 流/02-Readable可读流|02 Readable 可读流]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第6章 流/00-第6章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第6章 流/04-管道模式与流组合|04 管道模式与流组合]] ➡️
