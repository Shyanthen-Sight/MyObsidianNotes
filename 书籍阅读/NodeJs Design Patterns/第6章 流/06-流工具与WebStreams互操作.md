---
title: 06 流工具与 Web Streams 互操作
tags: [Node.js, 读书总结, 流, WebStreams]
book: Node.js Design Patterns 4e
chapter: 6
section: 06
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 06 · 流工具与 Web Streams 互操作

> [!quote] 一句话核心
> 可读流工具（映射、过滤、限流、归约）本质都是"**惰性可迭代的 Transform**"；而 **Web Streams** 是浏览器与 WHATWG 标准的流，Node 通过 `stream/web` 与 `Readable.fromWeb/toWeb` 让两套流可以互转。

⬅️ [[书籍阅读/NodeJs Design Patterns/第6章 流/05-流上的并发控制|05 流上的并发控制]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第6章 流/00-第6章导读|本章导读]] ｜ 下一章 [[书籍阅读/NodeJs Design Patterns/第7章 创建型设计模式/00-第7章导读|第7章 创建型设计模式]] ➡️

---

## 🧰 可读流的函数式工具

```js
import { Readable } from 'node:stream'

// 惰性：返回新的可读流，只有被消费时才真正拉取上游（组合子工厂）
async function* map(iterable, fn) { for await (const x of iterable) yield await fn(x) }
async function* filter(iterable, pred) { for await (const x of iterable) if (await pred(x)) yield x }
async function* limit(iterable, n) { let i = 0; for await (const x of iterable) { if (i++ >= n) return; yield x } }
async function reduce(iterable, fn, acc) { for await (const x of iterable) acc = await fn(acc, x); return acc }

// 用 async generator 串起来，再包回 Readable，就能继续 pipe / for await
const src = Readable.from(async function* () { yield 1; yield 2; yield 3; yield 4 }())
const out = Readable.from(filter(map(src, async (n) => n * 10), async (n) => n > 10))
let sum = 0
for await (const n of out) sum += n           // 20 + 30 + 40
console.log(sum)                               // 90
```

| 工具 | 作用 | 备注 |
| :--- | :--- | :--- |
| `map` / `filter` | 逐块变换 / 过滤 | 异步函数返回 Promise 会被 `await` |
| `limit(n)` | 只取前 n 块 | 等价于 `break` 提前退出迭代 |
| `takeWhile` / `skip` | 按条件截断 / 跳过 | 常与分页器组合 |
| `reduce` | 归约成单值 | 得到的是 Promise 而非流 |
| `Readable.from(iterable)` | 把（异步）迭代器变回流 | 可继续 `pipeline` |
| 消费端工具（如 `for await` + `AbortSignal`） | 取消/超时 | 见下 |

```js
// 消费端：带取消的异步迭代（for await 支持 break，也支持 AbortSignal 中断）
const ac = new AbortController()
setTimeout(() => ac.abort(new Error('超时')), 1000)
try {
  for await (const chunk of createReadStream('huge.tar', { signal: ac.signal })) {
    if (shouldStop(chunk)) break            // 提前退出会销毁流
  }
} catch (e) { console.error(e.message) }
```

## 🔄 Node 流 ↔ Web Streams

| 两套流 | Node `stream` | Web Streams（`node:stream/web`） |
| :--- | :--- | :--- |
| 可读 | `Readable` | `ReadableStream`（`getReader()`） |
| 可写 | `Writable` | `WritableStream`（`getWriter()`） |
| 变换 | `Transform` | `TransformStream` |
| 消费 | `for await` / `data` | `for await` / `reader.read()` |
| 典型来源 | 文件、socket、zlib | `fetch().body`、浏览器 API、`CompressionStream` |

```js
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { createWriteStream } from 'node:fs'

// Node → Web：fetch 的响应体就是 Web ReadableStream
const res = await fetch('https://example.com/big.bin')
const nodeStream = Readable.fromWeb(res.body)        // 转成 Node 可读流
await pipeline(nodeStream, createWriteStream('big.bin'))

// Web ← Node：把文件流交给只认 Web 流的 API
const webStream = Readable.toWeb(createReadStream('a.txt'))
const body = new Response(webStream)                  // 可直接作为 Request/Response 的 body
```

```js
// 用 Web TransformStream 做逐块大写（两套流都能用 for await 消费）
const { readable, writable } = new TransformStream({
  transform(chunk, controller) { controller.enqueue(chunk) },
})
```

> [!warning] 互转的两个实战坑
> 1. **`fromWeb` 需要显式的背压**：Web 流用 `reader.read()` + `controller.desiredSize` 控制，转换器已封装；但两套流混用时若用 `data` 事件消费，会绕过 Web 的拉取语义。
> 2. **取消要贯通**：客户端断开时 `fetch` 的 `AbortSignal` 应同时中止读流与写流，否则上游继续生产；用 `pipeline(..., { signal })` 最省事。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | `Readable.from` 可接受异步生成器 | 可以 | 官网 API 一致，并指出由迭代器驱动读取（惰性） | 一致 |
> | `Readable.fromWeb` / `toWeb` | 提供两套流互转 | 官网 `stream` 文档提供（v17+，v24 稳定度提升）；`stream/web` 导出的 Web 流接口已稳定 | 一致 |
> | `for await` 提前 `break` | 会销毁流 | 官网：迭代器提前终止时会调用 `destroy` | 一致 |
>
> 官方出处：[Readable.from](https://nodejs.org/api/stream.html#streamreadablefromiterable-options) ｜ [Readable.fromWeb](https://nodejs.org/api/stream.html#streamreadablefromwebreadablestream-options) ｜ [node:stream/web](https://nodejs.org/api/webstreams.html)

> [!quote]- 🧠 自测
> **Q1：** 为什么说这些工具是"惰性"的？
> **A1：** 它们返回新的流/生成器，不立即消费上游；只有下游拉取时才逐块执行，因此可自由组合且不额外占用大内存。
>
> **Q2：** `fetch().body` 拿到的是哪种流？要 `pipe` 文件需要做什么？
> **A2：** Web `ReadableStream`；用 `Readable.fromWeb(res.body)` 转成 Node 可读流后即可 `pipeline` 到文件。
>
> **Q3：** 通过流处理 10 万行 CSV 并求某列总和，最小实现是什么？
> **A3：** `createReadStream` → 逐块按行分割 → 累加目标列（用 `reduce` 工具或手写 `for await` 累加）。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第6章 流/05-流上的并发控制|05 流上的并发控制]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第6章 流/02-Readable可读流|02 Readable 可读流]]、[[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/04-异步迭代器与流|03 异步迭代器与流]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第6章 流/05-流上的并发控制|05 流上的并发控制]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第6章 流/00-第6章导读|本章导读]] ｜ 下一章 [[书籍阅读/NodeJs Design Patterns/第7章 创建型设计模式/00-第7章导读|第7章 创建型设计模式]] ➡️
