---
title: 02 阻塞 I/O 与非阻塞 I/O
tags: [Node.js, 读书总结, IO模型]
book: Node.js Design Patterns 4e
chapter: 1
section: 02
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 02 · 阻塞 I/O 与非阻塞 I/O

> [!quote] 一句话核心
> I/O 慢在"等待"而不是"计算"：**阻塞 I/O 让线程陪着设备一起等，非阻塞 I/O 让调用立刻返回、事后再来问结果**——后者是 Node 能用极少线程撑起大量连接的第一块基石。

⬅️ [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/01-Node.js设计哲学|01 设计哲学]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/00-第1章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/03-事件多路复用|03 事件解复用]] ➡️

---

## 🎯 为什么盯着 I/O 不放

计算机的基本操作里，I/O 是最慢的；慢的不是 CPU 算不动，而是**发请求到设备那一刻，到操作完成那一刻，中间隔着一段空白**：

| 存储 / 通道 | 访问延迟量级 | 带宽量级 |
| :--- | :--- | :--- |
| 内存（RAM） | 纳秒级（约 10⁻⁹ s） | 稳定在 GB/s |
| 磁盘 / 网络 | 毫秒级（约 10⁻³ s） | 从 MB/s 到乐观的 GB/s |
| 人的输入（点击、按键） | 取决于人，可能比磁盘慢几个数量级 | — |

I/O 本身通常不贵在 CPU，贵在**等待**。对 Web 服务来说，绝大多数请求时间花在查数据库、读文件、等网络响应上，而不是花在 JS 计算上。所以"如何等"决定了服务器能同时服务多少连接。

## 🚧 阻塞 I/O：线程陪着一起等

在传统阻塞模型里，一次 I/O 调用会**卡住当前线程**直到完成——磁盘访问可能几毫秒，等用户按键可能几分钟。

```js
// 阻塞式伪代码：线程停在这一行，直到 socket 有数据
const data = socket.read()   // blocks the thread until data is available
print(data)                  // 数据到了才继续往下走
```

这带来一个直接后果：**用阻塞 I/O 的 Web 服务器，一个线程同一时刻只能处理一个连接**。因为任何一个 socket 上的读操作都会把整个线程卡住，别的连接只能排队。传统解法是给每个连接开一个线程（或进程）：

![[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/img/图1-1-多线程处理多连接.webp|620]]

*图 1.1　多线程处理多连接：每个连接一个线程，彩色段是真正干活的时间，大片空白都在等 I/O（原书 Figure 1.1）*

> [!abstract] 读图要点
> 这张图里最扎眼的不是"线程多"，而是**每个线程的大部分时间都是空的**。线程并不便宜——占内存、触发上下文切换——养着一堆长期休眠的线程，等于同时浪费内存和 CPU 调度。

```js
// Node 里"同步 API"就是阻塞的直观样例：读完文件之前，什么都不干
import { readFileSync, readFile } from 'node:fs'

const t0 = performance.now()
const content = readFileSync('./big.log', 'utf8')   // 卡住 JS 主线程
console.log('读完了', content.length, `${(performance.now() - t0).toFixed(1)} ms`)

// 异步版本：先登记回调，立刻往下走
readFile('./big.log', 'utf8', (err, data) => {
  if (err) throw err
  console.log('异步读完', data.length)
})
console.log('这行会先打印')
```

## 🔄 非阻塞 I/O：先问一声，没数据就先走

大多数现代操作系统还支持另一种模式：系统调用**立刻返回**，不等待读写完成。如果没有数据，就返回一个约定的常量表示"现在没有"。

在 Unix 上，用 `fcntl()` 给文件描述符（本地文件或网络 socket 的引用）加上 `O_NONBLOCK` 标志位，把资源切成非阻塞模式；之后读操作没数据可读时，会返回错误码 `EAGAIN`。

```c
// Unix：把 fd 设为非阻塞模式（伪代码，省略错误处理）
#include <fcntl.h>

int flags = fcntl(fd, F_GETFL, 0);
fcntl(fd, F_SETFL, flags | O_NONBLOCK);   // 之后 read() 没数据立刻返回，errno = EAGAIN
```

最简单的用法是 **忙等待（busy-waiting）**：写个死循环，挨个儿问每个资源有没有数据——

```js
// 非阻塞 I/O + 主动轮询（原书伪代码的 JS 版）
const resources = [socketA, socketB, fileA]

while (resources.length > 0) {
  for (let i = resources.length - 1; i >= 0; i--) {
    const res = resources[i]
    const data = res.read()                 // 立刻返回，绝不阻塞
    if (data === NO_DATA_AVAILABLE) continue // 没数据？下一轮再问
    if (data === RESOURCE_CLOSED) {
      resources.splice(i, 1)                // 资源关闭，从名单移除
    } else {
      consumeData(data)                     // 有数据就处理
    }
  }
}
```

**问题来了**：这个循环确实能在一个线程里照看多个资源，但它在**空转**。绝大多数资源在绝大多数时刻都没有数据，CPU 却要一遍遍遍历它们——这就是"轮询浪费 CPU"。下一站的**事件解复用**（[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/03-事件多路复用|03 事件解复用]]）就是来解决"谁来等、怎么等得不烧 CPU"的。

## 💻 代码验证：同步到底卡住了谁

"阻塞"最直观的证据不是接口慢，而是**它把事件循环卡死了**：在同步调用执行期间，定时器、回调、别的请求全都停摆。

```js
// block-vs-async.mjs —— 用事件循环延迟探针观察主线程是否被占住
import crypto from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'

let last = performance.now()
const probe = setInterval(() => {
  const now = performance.now()
  // 探针每 50ms 该跑一次；超出的部分就是事件循环被堵的时间
  console.log(`事件循环延迟约 ${(now - last - 50).toFixed(0)} ms`)
  last = now
}, 50)

await sleep(120) // 先让探针正常跑两三次
last = performance.now()

// ① 同步：JS 主线程被 pbkdf2Sync 独占，探针完全插不进来
crypto.pbkdf2Sync('password', 'salt', 200_000, 64, 'sha512')

await sleep(120) // 让探针有机会报告"刚才被堵了多久"
last = performance.now()

// ② 异步：pbkdf2 丢给 libuv 线程池，主线程继续服务事件循环
crypto.pbkdf2('password', 'salt', 200_000, 64, 'sha512', (err, key) => {
  if (err) throw err
  console.log('异步派生的密钥长度:', key.length)
})

await sleep(400)
clearInterval(probe)
```

```text
# 运行：node block-vs-async.mjs（机器不同，数字有差异）
事件循环延迟约 0 ms
事件循环延迟约 0 ms
事件循环延迟约 780 ms     ← ① 同步阶段：探针被卡了将近 0.8 秒
事件循环延迟约 0 ms
事件循环延迟约 0 ms
异步派生的密钥长度: 64   ← ② 计算期间事件循环照常运转
```

> [!note] 一个容易被忽略的细节
> `pbkdf2` 的异步版并没有变成"内核级非阻塞"，它只是把任务交给了**线程池**（libuv 默认 4 个线程）。所以它不堵 JS 主线程，但并发放满 4 个之后，第 5 个加密任务仍然要排队。细节见 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/05-libuv引擎|05 libuv 引擎]]。

## 📊 三种模型横向对比

| 维度        | 阻塞 I/O          | 非阻塞 I/O + 轮询 | 事件解复用（下一站） |
| :-------- | :-------------- | :----------- | :--------- |
| 调用返回时机    | I/O 完成后         | 调用立刻返回       | 调用立刻返回     |
| 谁来"等"     | 线程自己阻塞          | 线程死循环反复问     | 内核负责等待并唤醒  |
| 并发靠什么     | 多线程 / 多进程       | 单线程，但空转      | 单线程 + 事件通知 |
| CPU 占用    | 等的时候不占，但线程多、切换多 | **空转，浪费严重**  | 等待时不占 CPU  |
| 单线程能扛的连接数 | 1 个             | 多个（代价是烧 CPU） | 大量         |

> [!warning] 边界、坑与反模式
> 1. **在服务端调同步 API**：`readFileSync`、`execSync`、`pbkdf2Sync`、同步压缩，都会把整个事件循环堵住——不是"这个请求慢一点"，而是"所有请求一起停"。
> 2. **一次读超大文件**：哪怕用异步 `readFile`，也会先把整个文件塞进内存。真正流式处理要用流（第 6 章）。
> 3. **以为"异步 API = 不用花钱"**：走线程池的异步操作（`fs`、`crypto.pbkdf2`、`zlib`、`dns.lookup`）受线程池大小约束。
> 4. **`fs.existsSync` / `statSync` 之类"很快"的同步调用**：单次确实快，但在高并发路径上被调用成千上万次，累积延迟照样可观。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | I/O 慢在等待、CPU 不忙 | 以延迟、带宽量级论证 I/O 是瓶颈 | 官网 Learn 文档同样以"libuv 线程池 / 事件循环"解释阻塞代价：不要用同步 API 阻塞事件循环 | 一致 |
> | 同步 API 阻塞线程 | `socket.read()` 会卡住线程 | `fs` 文档明确：同步 API 会**阻塞 Node.js 事件循环**，直到操作完成或失败 | 一致 |
> | 非阻塞 I/O 与 `EAGAIN` | 以 Unix `O_NONBLOCK` / `EAGAIN` 为背景 | 属操作系统知识，nodejs.org 不讲；Node 侧由 libuv 用 `epoll` / `kqueue` / IOCP 封装 | 非 Node 核心（背景知识） |
> | 异步 = 内核非阻塞？ | 书在第 5 节才提"常规文件需线程池模拟" | 官网 CLI 文档给出 `UV_THREADPOOL_SIZE`：默认 **4**，最大 1024；`fs` 异步 API 依赖线程池 | 书为简化（本篇已提前点明） |
>
> 官方出处：[不要阻塞事件循环](https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop) ｜ [fs 同步 API](https://nodejs.org/api/fs.html#synchronous-api) ｜ [UV_THREADPOOL_SIZE](https://nodejs.org/api/cli.html#uv_threadpool_sizesize) ｜ [crypto.pbkdf2](https://nodejs.org/api/crypto.html#cryptopbkdf2password-salt-iterations-keylen-digest-callback)

**🧠 自测（3 题）**

1. 为什么说"阻塞 I/O 的服务器一个线程只能处理一个连接"？
2. 非阻塞 I/O + 轮询已经能单线程处理多连接了，为什么还说它不好？
3. 在请求处理函数里调用 `readFileSync`，会对其他请求造成什么影响？

> [!quote]- 参考答案（点击展开）
> 1. 线程一旦发起阻塞读，就要等这次 I/O 完成才能继续执行代码，期间别的 socket 的读写和回调都无法被处理；想并发只能给每个连接另开线程/进程。
> 2. 轮询要不断遍历所有资源问"好了没"，绝大多数资源都没就绪，CPU 时间被大量浪费；而且连接数越多空转越严重。
> 3. 阻塞期间整个事件循环停转：新连接、定时器、其他已就绪的 I/O 回调全部无法执行，表现为所有请求延迟飙升甚至超时；应改用异步 API 或流。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/01-Node.js设计哲学|01 设计哲学]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/03-事件多路复用|03 事件解复用]]、[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/05-libuv引擎|05 libuv 引擎]] ｜ **延伸**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/06-Node.js运行机制|06 运行机制]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/01-Node.js设计哲学|01 设计哲学]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/00-第1章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/03-事件多路复用|03 事件解复用]] ➡️

