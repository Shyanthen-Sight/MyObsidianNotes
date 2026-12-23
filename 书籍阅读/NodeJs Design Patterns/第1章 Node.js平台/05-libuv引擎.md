---
title: 05 libuv：Node 的 I/O 引擎
tags: [Node.js, 读书总结, libuv, 事件循环]
book: Node.js Design Patterns 4e
chapter: 1
section: 05
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
handwriting-page-id: 3aeff23d-4873-4b2a-bc54-15150ae6d2c7
---

# 05 · libuv：Node 的 I/O 引擎

> [!quote] 一句话核心
> libuv 是 Node 用 C 写的**跨平台 I/O 引擎**：它把 `epoll` / `kqueue` / IOCP 的差异抹平，对外提供统一的 **事件循环、句柄与请求、线程池**——Reactor 模式在 Node 里能落地，全靠它。

⬅️ [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/04-Reactor模式|04 Reactor 模式]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/00-第1章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/06-Node.js运行机制|06 Node.js 运行机制]] ➡️

---

## 🎯 为什么需要 libuv

直接拿操作系统的解复用接口写 Node，会立刻撞上三堵墙：

1. **平台各不相同**：Linux 是 `epoll`，macOS / BSD 是 `kqueue`，Windows 是 IOCP。业务代码不可能写三套。
2. **同一平台内，不同资源的脾气也不同**：在 Unix 上，**常规文件系统文件不支持非阻塞操作**——内核总是"立刻告诉你能读"，这个"能读"是假的，真读盘照样卡住。
3. **I/O 之外还有一堆异步事**：DNS 解析、加解密、压缩、信号处理……不是所有都适合塞进事件循环。

所以 Node 核心团队写了 libuv：对上给 Node 提供一套统一 API，对下适配各操作系统的原生机制。它不仅抽象系统调用，还**实现了 Reactor 模式**——提供创建事件循环、管理事件队列、运行异步 I/O、排队其他任务的完整能力。

```mermaid
flowchart TB
    subgraph NodeJS["Node.js 应用"]
        JS["你的 JavaScript 代码"]
        CORE["Node 核心 JS 库<br/>fs / net / http / dns …"]
        BIND["C++ Bindings<br/>把 libuv 暴露给 JS"]
    end
    subgraph LIBUV["libuv"]
        LOOP["事件循环<br/>timers / poll / check …"]
        POOL["线程池<br/>默认 4 线程"]
        HANDLES["句柄 Handles<br/>长生命周期"]
        REQS["请求 Requests<br/>短生命周期"]
    end
    OS["操作系统<br/>epoll · kqueue · IOCP · 线程"]

    JS --> CORE --> BIND --> LOOP
    BIND --> POOL
    LOOP --> HANDLES
    LOOP --> REQS
    POOL --> OS
    LOOP --> OS
```

## 🧱 两个核心抽象：Handle 与 Request

| 抽象 | 生命周期 | 代表 | C 类型 |
| :--- | :--- | :--- | :--- |
| **Handle（句柄）** | 长；可多次触发事件，需显式关闭 | TCP 服务器、定时器、`fs.watch` 监听器、UDP socket | `uv_tcp_t`、`uv_timer_t`、`uv_fs_event_t` |
| **Request（请求）** | 短；一次操作一个，完成后释放 | 一次 `write`、一次 `getaddrinfo`、一次 `fs.open` | `uv_write_t`、`uv_getaddrinfo_t`、`uv_fs_t` |

一句话记：**句柄是"一直开着的水龙头"，请求是"接一杯水"**。上一篇说"进程在没有活跃句柄或请求时退出"，对应的就是这两类东西。

## 🧵 线程池：libuv 替你"假装非阻塞"

回到墙 2：常规文件不能真正非阻塞。libuv 的办法是——**把这类操作丢给线程池里的工作线程去阻塞**，主线程（事件循环）丝毫不受影响，等工作线程干完再把结果作为事件送回来。

会用到线程池的常见 API：

| 模块 / API                                        | 是否走线程池 | 说明                          |
| :---------------------------------------------- | :----: | :-------------------------- |
| `fs.*` 异步文件 API（`readFile`、`stat`…）             |   ✅    | 大多如此，`fs.watch` 走系统监听机制     |
| `crypto.pbkdf2` / `scrypt` / `randomBytes`（异步版） |   ✅    | CPU 密集，适合丢给线程池              |
| `zlib` 异步压缩 / 解压                                |   ✅    | 同上                          |
| `dns.lookup`（按系统配置解析）                           |   ✅    | 注意：`dns.resolve*` 走网络，不走线程池 |
| 网络 socket 的读写                                   |   ❌    | 靠解复用器，不需要线程池                |

**线程池多大？** 默认 **4** 个线程，可以用环境变量 `UV_THREADPOOL_SIZE` 调大（官方文档给出的上限是 1024）。这就是为什么"我用了异步 API，怎么第 5 个任务还是慢了"：

```js
// pool.mjs —— 6 个异步 pbkdf2 任务，观察线程池的“批次”
import crypto from 'node:crypto'
import { promisify } from 'node:util'

const pbkdf2 = promisify(crypto.pbkdf2)
const t0 = performance.now()
const ONE = () => `${(performance.now() - t0).toFixed(0).padStart(4)} ms`

const jobs = Array.from({ length: 6 }, (_, i) =>
  pbkdf2('password', `salt-${i}`, 300_000, 64, 'sha512').then(key => {
    console.log(`任务 #${i + 1} 完成 @ ${ONE()}，密钥 ${key.length} 字节`)
  })
)

await Promise.all(jobs)
console.log('全部完成 @', ONE())
```

```bash
# 默认线程池 = 4：前 4 个几乎同时完成，后 2 个等空位
$ node pool.mjs
任务 #0 完成 @  410 ms
任务 #3 完成 @  418 ms
任务 #1 完成 @  422 ms
任务 #2 完成 @  431 ms
任务 #4 完成 @  835 ms     ← 第二批：等前面腾出线程
任务 #5 完成 @  840 ms
全部完成 @  845 ms

# 把线程池扩到 6：6 个任务一批完成（受 CPU 核数限制，未必线性变快）
$ UV_THREADPOOL_SIZE=6 node pool.mjs
```

> [!tip] 线程池不是越大越好
> 线程池超过 CPU 核数后，CPU 密集任务（如 `pbkdf2`）只会互相抢核、增加上下文切换。调大线程池主要收益在**阻塞型任务**（大量文件 I/O、`dns.lookup`）；如果是纯计算，更该考虑 worker threads 或拆服务（第 11 章）。

## 💻 libuv 不是 Node 专属

libuv 是一套独立的 C 库，同样的"定时器 + 事件循环"也可以直接用 C 写——这能帮你把 Node 的"神秘机制"还原成普通工程：

```c
// timer.c —— 不经过 Node，直接使用 libuv 的事件循环
#include <uv.h>
#include <stdio.h>

static void on_timer(uv_timer_t *handle) {
    printf("1 秒到了：事件循环里触发回调\n");
    uv_timer_stop(handle);
    uv_close((uv_handle_t *)handle, NULL);   // 关闭句柄，否则循环不会退出
}

int main(void) {
    uv_loop_t *loop = uv_default_loop();     // 创建 / 获取事件循环
    uv_timer_t timer;
    uv_timer_init(loop, &timer);             // 初始化句柄
    uv_timer_start(&timer, on_timer, 1000, 0); // 1000ms 后触发一次

    uv_run(loop, UV_RUN_DEFAULT);            // 进入事件循环，等价于 Node 启动
    uv_loop_close(loop);
    return 0;
}
```

```bash
# 安装 libuv 开发库后（macOS: brew install libuv；Ubuntu: apt install libuv1-dev）
$ cc timer.c $(pkg-config --cflags --libs libuv) -o timer && ./timer
1 秒到了：事件循环里触发回调
```

对照一下：`uv_timer_t` 是句柄，`uv_timer_start` 里的 `on_timer` 就是 handler，`uv_run` 就是 `node app.js` 之后发生的事。

## 🧩 书中脉络：libuv 在整章的位置

```text
阻塞 I/O（线程陪着等）
   ↓ 非阻塞 I/O（立刻返回，但轮询烧 CPU）
事件解复用（内核替我等：epoll / kqueue / IOCP）
   ↓ 操作系统接口不统一 + 文件不支持非阻塞
libuv（统一抽象 + 事件循环 + 线程池）
   ↓
Reactor 模式在 Node 中落地（请求 + 回调 handler）
```

> [!warning] 边界、坑与反模式
> 1. **大量小文件 I/O 可能打满线程池**：默认只有 4 个线程，`fs` 异步操作一多就排队，表现为"用了异步还是慢"；排查时先看是不是线程池饥饿。
> 2. **在请求路径上调用 `pbkdf2` / `scrypt` 同步版**：直接堵死主线程；异步版也别无脑铺并发，注意线程池上限。
> 3. **`dns.lookup` 与 `dns.resolve` 混淆**：前者用线程池、受 `UV_THREADPOOL_SIZE` 影响；后者走 `c-ares` 网络查询，不受线程池约束。
> 4. **以为 window/Linux 行为完全一致**：libuv 抹平了大部分差异，但某些文件系统事件、`fs.watch` 的行为在不同平台仍有差别，生产代码要留意。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | libuv 的定位 | Node 的低层 I/O 引擎，抽象系统调用并实现 Reactor | 官网 Learn 文档：Node 的事件循环由 libuv 提供；libuv 设计文档：跨平台事件循环、句柄、线程池 | 一致 |
> | 常规文件不支持非阻塞，需另开线程模拟 | 书中提到 Unix 常规文件需用事件循环之外的线程 | libuv 文档：文件系统操作在线程池中调用阻塞函数以模拟异步 | 一致 |
> | 线程池大小 | 第 1 章未给出具体数字 | 官网 CLI 文档：`UV_THREADPOOL_SIZE` 默认 **4**、最大 1024；`fs` / `crypto` 异步 API 依赖线程池 | 书未展开（官网有明示） |
> | 各平台解复用接口 | `epoll` / `kqueue` / IOCP | libuv 文档列出了这些后端；IOCP 与其它两个机制不同（完成端口） | 一致（细节书为简化） |
>
> 官方出处：[UV_THREADPOOL_SIZE](https://nodejs.org/api/cli.html#uv_threadpool_sizesize) ｜ [The Node.js Event Loop](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick) ｜ [libuv Design Overview](https://docs.libuv.org/en/v1.x/design.html) ｜ [libuv File System](https://docs.libuv.org/en/v1.x/fs.html)

**🧠 自测（3 题）**

1. libuv 的两大核心职责是什么？
2. 为什么 `fs.readFile` 是异步的，却在 Unix 上仍用到了线程？那它还会阻塞事件循环吗？
3. `UV_THREADPOOL_SIZE=8` 一定能让 CPU 密集任务快一倍吗？

> [!quote]- 参考答案（点击展开）
> 1. ① 统一抽象各操作系统的解复用接口与非阻塞行为，提供跨平台事件循环；② 在事件循环之外提供线程池，承接文件 I/O、DNS 查询、加解密、压缩等需要阻塞或耗 CPU 的操作。
> 2. Unix 的常规文件不支持真正的非阻塞读，libuv 只能把阻塞的文件操作交给线程池处理；只要线程池有空位，主线程事件循环不会被阻塞，但线程池满了之后新任务会排队。
> 3. 不一定。线程池只对阻塞型等待有效；纯 CPU 计算超过核数后只会互相争抢，还增加上下文切换开销，通常保持默认或接近核数即可。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/03-事件多路复用|03 事件解复用]]、[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/04-Reactor模式|04 Reactor 模式]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/06-Node.js运行机制|06 运行机制]]、[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/02-阻塞IO与非阻塞IO|02 阻塞 I/O 与非阻塞 I/O]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/04-Reactor模式|04 Reactor 模式]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/00-第1章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/06-Node.js运行机制|06 Node.js 运行机制]] ➡️

